
def update_shelter_quantity(
    client,
    shelter,
    quantity
):

    return client.put(

        f"/api/shelters/{shelter['id']}",

        json={
            "name": shelter["name"],
            "address": shelter["address"],
            "contact": shelter["contact"],
            "itemType": shelter["itemType"],
            "priority": shelter["priority"],
            "requestedQuantity": quantity,
            "version": shelter["version"]
        }

    )


def prepare_reassignment(
    client,
    delivery_setup,
    create_claim,
    create_shelter,
    new_quantity=10
):

    source = delivery_setup["shelter"]

    target = create_shelter(quantity=50)

    claim = create_claim(**delivery_setup)

    assert claim.status_code == 201, claim.text

    delivery = claim.json()

    pickup = client.post(

        f"/api/deliveries/{delivery['id']}/pickup",

        json={"version": delivery["version"]}

    )

    assert pickup.status_code == 200, pickup.text

    delivery = pickup.json()

    source = client.get(
        f"/api/shelters/{source['id']}"
    ).json()

    update = update_shelter_quantity(
        client,
        source,
        new_quantity
    )

    assert update.status_code == 200, update.text

    source = update.json()

    return source, target, delivery


def test_demand_change_creates_alert(
    client,
    delivery_setup,
    create_claim,
    create_shelter
):

    source, target, delivery = prepare_reassignment(
        client,
        delivery_setup,
        create_claim,
        create_shelter
    )

    response = client.get(
        "/api/reassignments/alerts"
    )

    assert response.status_code == 200

    alerts = response.json()

    alert = next(

        item for item in alerts

        if item["shelterRequestId"] == source["id"]

    )

    assert alert["excessQuantity"] == 20

    assert alert["requestedQuantity"] == 10

    assert alert["allocatedQuantity"] == 30

    assert len(alert["affectedDeliveries"]) == 1


def test_stale_shelter_version_rejected(
    client,
    create_shelter
):

    shelter = create_shelter(quantity=30)

    first = update_shelter_quantity(
        client,
        shelter,
        20
    )

    second = update_shelter_quantity(
        client,
        shelter,
        10
    )

    assert first.status_code == 200

    assert second.status_code == 409


def test_partial_reassignment(
    client,
    delivery_setup,
    create_claim,
    create_shelter
):

    source, target, delivery = prepare_reassignment(
        client,
        delivery_setup,
        create_claim,
        create_shelter
    )

    before = client.get(
        "/api/inventory/summary"
    ).json()

    payload = {
        "deliveryId": delivery["id"],
        "targetShelterId": target["id"],
        "quantity": 20,
        "deliveryVersion": delivery["version"],
        "sourceShelterVersion": source["version"],
        "targetShelterVersion": target["version"]
    }

    response = client.post(
        "/api/reassignments",
        json=payload
    )

    assert response.status_code == 201, response.text

    result = response.json()

    assert result["reassignmentType"] == "Partial"

    assert result["remainingQuantity"] == 10

    assert result["quantity"] == 20

    assert (
        result["originalDeliveryId"]
        != result["reassignedDeliveryId"]
    )

    updated_source = client.get(
        f"/api/shelters/{source['id']}"
    ).json()

    updated_target = client.get(
        f"/api/shelters/{target['id']}"
    ).json()

    assert updated_source["allocatedQuantity"] == 10

    assert updated_target["allocatedQuantity"] == 20

    assert updated_source["excessQuantity"] == 0

    after = client.get(
        "/api/inventory/summary"
    ).json()

    assert before == after

    history = client.get(
        "/api/reassignments/history"
    )

    assert history.status_code == 200, history.text

    assert len(history.json()) == 1

    # Verify the split delivery records.

    original = client.get(

        f"/api/deliveries/{result['originalDeliveryId']}"

    ).json()

    reassigned = client.get(

        f"/api/deliveries/{result['reassignedDeliveryId']}"

    ).json()

    assert original["quantity"] == 10

    assert reassigned["quantity"] == 20

    assert original["status"] == "In Transit"

    assert reassigned["status"] == "In Transit"

    # Complete the first delivery.

    first = client.post(

        f"/api/deliveries/{original['id']}/complete",

        json={"version": original["version"]}

    )

    assert first.status_code == 200, first.text

    volunteer_id = delivery_setup["volunteer"]["id"]

    volunteer = client.get(
        f"/api/volunteers/{volunteer_id}"
    ).json()

    assert volunteer["status"] == "Busy"

    # Fetch the latest version and complete
    # the second delivery.

    reassigned = client.get(

        f"/api/deliveries/{reassigned['id']}"

    ).json()

    second = client.post(

        f"/api/deliveries/{reassigned['id']}/complete",

        json={"version": reassigned["version"]}

    )

    assert second.status_code == 200, second.text

    volunteer = client.get(
        f"/api/volunteers/{volunteer_id}"
    ).json()

    assert volunteer["status"] == "Available"

    summary = client.get(
        "/api/inventory/summary"
    ).json()

    assert summary["totalDelivered"] == 30

    assert summary["totalInTransit"] == 0


def test_full_reassignment(
    client,
    delivery_setup,
    create_claim,
    create_shelter
):

    source, target, delivery = prepare_reassignment(
        client,
        delivery_setup,
        create_claim,
        create_shelter,
        new_quantity=0
    )

    response = client.post(

        "/api/reassignments",

        json={
            "deliveryId": delivery["id"],
            "targetShelterId": target["id"],
            "quantity": 30,
            "deliveryVersion": delivery["version"],
            "sourceShelterVersion": source["version"],
            "targetShelterVersion": target["version"]
        }

    )

    assert response.status_code == 201, response.text

    result = response.json()

    assert result["reassignmentType"] == "Full"

    assert result["remainingQuantity"] == 0

    assert (
        result["originalDeliveryId"]
        == result["reassignedDeliveryId"]
    )

    deliveries = client.get(
        "/api/deliveries/active"
    ).json()

    assert len(deliveries) == 1

    assert deliveries[0]["quantity"] == 30

    assert (
        deliveries[0]["shelterRequestId"]
        == target["id"]
    )

    updated_source = client.get(
        f"/api/shelters/{source['id']}"
    ).json()

    updated_target = client.get(
        f"/api/shelters/{target['id']}"
    ).json()

    assert updated_source["allocatedQuantity"] == 0

    assert updated_target["allocatedQuantity"] == 30


def test_duplicate_reassignment_rejected(
    client,
    delivery_setup,
    create_claim,
    create_shelter
):

    source, target, delivery = prepare_reassignment(
        client,
        delivery_setup,
        create_claim,
        create_shelter
    )

    payload = {
        "deliveryId": delivery["id"],
        "targetShelterId": target["id"],
        "quantity": 20,
        "deliveryVersion": delivery["version"],
        "sourceShelterVersion": source["version"],
        "targetShelterVersion": target["version"]
    }

    first = client.post(
        "/api/reassignments",
        json=payload
    )

    second = client.post(
        "/api/reassignments",
        json=payload
    )

    assert first.status_code == 201, first.text

    assert second.status_code == 409, second.text

    history = client.get(
        "/api/reassignments/history"
    ).json()

    assert len(history) == 1
