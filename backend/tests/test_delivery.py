
def test_complete_delivery_lifecycle(
    client,
    delivery_setup,
    create_claim
):

    point = delivery_setup["point"]
    shelter = delivery_setup["shelter"]
    volunteer = delivery_setup["volunteer"]

    response = create_claim(
        point,
        shelter,
        volunteer
    )

    assert response.status_code == 201, response.text

    delivery = response.json()

    assert delivery["status"] == "Claimed"

    delivery_id = delivery["id"]

    # Confirm pickup

    pickup = client.post(

        f"/api/deliveries/{delivery_id}/pickup",

        json={
            "version": delivery["version"]
        }

    )

    assert pickup.status_code == 200, pickup.text

    picked_up = pickup.json()

    assert picked_up["status"] == "In Transit"

    assert picked_up["pickedUpAt"]

    # Verify inventory movement

    summary = client.get(
        "/api/inventory/summary"
    ).json()

    assert summary["totalReserved"] == 0

    assert summary["totalInTransit"] == 30

    # Confirm delivery

    completed = client.post(

        f"/api/deliveries/{delivery_id}/complete",

        json={
            "version": picked_up["version"]
        }

    )

    assert completed.status_code == 200, completed.text

    assert completed.json()["status"] == "Delivered"

    assert completed.json()["deliveredAt"]

    summary = client.get(
        "/api/inventory/summary"
    ).json()

    assert summary["totalInTransit"] == 0

    assert summary["totalDelivered"] == 30

    updated_shelter = client.get(
        f"/api/shelters/{shelter['id']}"
    ).json()

    assert updated_shelter["deliveredQuantity"] == 30

    assert updated_shelter["allocatedQuantity"] == 0

    assert updated_shelter["pendingQuantity"] == 0

    updated_volunteer = client.get(
        f"/api/volunteers/{volunteer['id']}"
    ).json()

    assert updated_volunteer["status"] == "Available"


def test_duplicate_pickup_rejected(
    client,
    delivery_setup,
    create_claim
):

    response = create_claim(**delivery_setup)

    assert response.status_code == 201

    delivery = response.json()

    url = (
        f"/api/deliveries/{delivery['id']}/pickup"
    )

    payload = {
        "version": delivery["version"]
    }

    first = client.post(url, json=payload)

    second = client.post(url, json=payload)

    assert first.status_code == 200

    assert second.status_code == 409

    summary = client.get(
        "/api/inventory/summary"
    ).json()

    assert summary["totalInTransit"] == 30

    assert summary["totalReserved"] == 0


def test_duplicate_completion_rejected(
    client,
    delivery_setup,
    create_claim
):

    response = create_claim(**delivery_setup)

    assert response.status_code == 201

    delivery = response.json()

    pickup = client.post(

        f"/api/deliveries/{delivery['id']}/pickup",

        json={"version": delivery["version"]}

    )

    assert pickup.status_code == 200

    picked_up = pickup.json()

    url = (
        f"/api/deliveries/{delivery['id']}/complete"
    )

    payload = {
        "version": picked_up["version"]
    }

    first = client.post(url, json=payload)

    second = client.post(url, json=payload)

    assert first.status_code == 200

    assert second.status_code == 409

    summary = client.get(
        "/api/inventory/summary"
    ).json()

    assert summary["totalDelivered"] == 30


def test_cancel_delivery_restores_inventory(
    client,
    delivery_setup,
    create_claim
):

    response = create_claim(**delivery_setup)

    assert response.status_code == 201

    delivery = response.json()

    cancelled = client.post(

        f"/api/deliveries/{delivery['id']}/cancel",

        json={
            "version": delivery["version"]
        }

    )

    assert cancelled.status_code == 200

    assert cancelled.json()["status"] == "Cancelled"

    summary = client.get(
        "/api/inventory/summary"
    ).json()

    assert summary["totalAvailable"] == 30

    assert summary["totalReserved"] == 0

    shelter_id = delivery_setup["shelter"]["id"]

    shelter = client.get(
        f"/api/shelters/{shelter_id}"
    ).json()

    assert shelter["allocatedQuantity"] == 0

    assert shelter["pendingQuantity"] == 30

    volunteer_id = delivery_setup["volunteer"]["id"]

    volunteer = client.get(
        f"/api/volunteers/{volunteer_id}"
    ).json()

    assert volunteer["status"] == "Available"


def test_claim_exceeding_capacity_rejected(
    client,
    create_point,
    create_donation,
    create_shelter,
    create_volunteer,
    create_claim
):

    point = create_point()

    create_donation(point["id"], 50)

    shelter = create_shelter(quantity=50)

    volunteer = create_volunteer(capacity=10)

    response = create_claim(
        point,
        shelter,
        volunteer,
        quantity=20
    )

    assert response.status_code == 400

    summary = client.get(
        "/api/inventory/summary"
    ).json()

    assert summary["totalAvailable"] == 50

    assert summary["totalReserved"] == 0
