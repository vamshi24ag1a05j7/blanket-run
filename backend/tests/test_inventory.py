
def assert_inventory_consistency(client):

    response = client.get("/api/inventory")

    assert response.status_code == 200

    for stock in response.json():

        quantities = [

            stock["availableQuantity"],

            stock["reservedQuantity"],

            stock["inTransitQuantity"],

            stock["deliveredQuantity"]

        ]

        assert all(
            quantity >= 0
            for quantity in quantities
        )

        assert stock["totalQuantity"] == sum(
            quantities
        )


def test_multiple_donations(
    client,
    create_point,
    create_donation
):

    point = create_point()

    create_donation(point["id"], 50)

    create_donation(point["id"], 20)

    create_donation(
        point["id"],
        10,
        item_type="Jacket"
    )

    summary = client.get(
        "/api/inventory/summary"
    ).json()

    assert summary["totalBlankets"] == 70

    assert summary["totalJackets"] == 10

    assert summary["totalAvailable"] == 80

    assert_inventory_consistency(client)


def test_negative_donation_rejected(
    client,
    create_point
):

    point = create_point()

    response = client.post(

        "/api/inventory/donations",

        json={
            "collectionPointId": point["id"],
            "itemType": "Blanket",
            "quantity": -10
        }

    )

    assert response.status_code == 422

    assert_inventory_consistency(client)


def test_zero_donation_rejected(
    client,
    create_point
):

    point = create_point()

    response = client.post(

        "/api/inventory/donations",

        json={
            "collectionPointId": point["id"],
            "itemType": "Blanket",
            "quantity": 0
        }

    )

    assert response.status_code == 422


def test_inventory_consistency_after_claim(
    client,
    delivery_setup,
    create_claim
):

    response = create_claim(**delivery_setup)

    assert response.status_code == 201

    assert_inventory_consistency(client)


def test_inventory_consistency_after_pickup(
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

    assert_inventory_consistency(client)


def test_inventory_consistency_after_completion(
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

    completed = client.post(

        f"/api/deliveries/{delivery['id']}/complete",

        json={"version": pickup.json()["version"]}

    )

    assert completed.status_code == 200

    assert_inventory_consistency(client)
