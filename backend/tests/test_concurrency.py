
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier

from fastapi.testclient import TestClient

from app.main import app


def simultaneous_claims(payloads):

    barrier = Barrier(len(payloads))

    def submit_claim(payload):

        with TestClient(app) as client:

            barrier.wait(timeout=15)

            response = client.post(
                "/api/deliveries/claim",
                json=payload
            )

            return response.status_code, response.json()

    with ThreadPoolExecutor(
        max_workers=len(payloads)
    ) as executor:

        results = list(
            executor.map(submit_claim, payloads)
        )

    return results


def build_payload(
    point,
    shelter,
    volunteer,
    quantity=30
):

    return {
        "collectionPointId": point["id"],
        "shelterRequestId": shelter["id"],
        "volunteerId": volunteer["id"],
        "itemType": "Blanket",
        "quantity": quantity
    }


def test_prevent_double_inventory_claim(
    client,
    create_point,
    create_donation,
    create_shelter,
    create_volunteer
):

    point = create_point()

    create_donation(
        point["id"],
        quantity=30
    )

    shelter_a = create_shelter(quantity=30)

    shelter_b = create_shelter(quantity=30)

    volunteer_a = create_volunteer()

    volunteer_b = create_volunteer()

    results = simultaneous_claims([

        build_payload(
            point,
            shelter_a,
            volunteer_a
        ),

        build_payload(
            point,
            shelter_b,
            volunteer_b
        )

    ])

    statuses = sorted(
        result[0] for result in results
    )

    assert statuses == [201, 409], results

    inventory = client.get(
        f"/api/inventory/{point['id']}"
    ).json()

    stock = inventory[0]

    assert stock["availableQuantity"] == 0

    assert stock["reservedQuantity"] == 30

    assert stock["totalQuantity"] == 30

    deliveries = client.get(
        "/api/deliveries"
    ).json()

    assert len(deliveries) == 1

    volunteers = client.get(
        "/api/volunteers"
    ).json()

    assert sorted(
        v["status"] for v in volunteers
    ) == ["Available", "Busy"]

    shelters = client.get(
        "/api/shelters"
    ).json()

    assert sum(
        s["allocatedQuantity"] for s in shelters
    ) == 30


def test_prevent_shelter_overallocation(
    client,
    create_point,
    create_donation,
    create_shelter,
    create_volunteer
):

    point_a = create_point()

    point_b = create_point()

    create_donation(point_a["id"], 50)

    create_donation(point_b["id"], 50)

    shelter = create_shelter(quantity=30)

    volunteer_a = create_volunteer()

    volunteer_b = create_volunteer()

    results = simultaneous_claims([

        build_payload(
            point_a,
            shelter,
            volunteer_a
        ),

        build_payload(
            point_b,
            shelter,
            volunteer_b
        )

    ])

    assert sorted(
        result[0] for result in results
    ) == [201, 409], results

    updated_shelter = client.get(
        f"/api/shelters/{shelter['id']}"
    ).json()

    assert updated_shelter["allocatedQuantity"] == 30

    assert updated_shelter["pendingQuantity"] == 0

    summary = client.get(
        "/api/inventory/summary"
    ).json()

    assert summary["totalReserved"] == 30

    assert summary["totalAvailable"] == 70


def test_prevent_double_volunteer_assignment(
    client,
    create_point,
    create_donation,
    create_shelter,
    create_volunteer
):

    point_a = create_point()

    point_b = create_point()

    create_donation(point_a["id"], 50)

    create_donation(point_b["id"], 50)

    shelter_a = create_shelter(quantity=30)

    shelter_b = create_shelter(quantity=30)

    volunteer = create_volunteer()

    results = simultaneous_claims([

        build_payload(
            point_a,
            shelter_a,
            volunteer
        ),

        build_payload(
            point_b,
            shelter_b,
            volunteer
        )

    ])

    assert sorted(
        result[0] for result in results
    ) == [201, 409], results

    deliveries = client.get(
        "/api/deliveries/active"
    ).json()

    assert len(deliveries) == 1

    updated_volunteer = client.get(
        f"/api/volunteers/{volunteer['id']}"
    ).json()

    assert updated_volunteer["status"] == "Busy"

    summary = client.get(
        "/api/inventory/summary"
    ).json()

    assert summary["totalReserved"] == 30

    assert summary["totalAvailable"] == 70
