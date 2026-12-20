
import pytest

from app.services.smart_match import (
    calculate_match_score
)


def test_matching_score_calculation():

    score = calculate_match_score(

        priority="Critical",

        quantity=30,

        pending=40,

        capacity=30,

        available=80

    )

    assert score["priorityScore"] == 40

    assert score["fulfillmentScore"] == 22.5

    assert score["capacityScore"] == 20

    assert score["stockScore"] == 10

    assert score["totalScore"] == pytest.approx(
        92.5
    )


def test_smart_match_recommendations(
    client,
    create_point,
    create_donation,
    create_shelter,
    create_volunteer
):

    point = create_point()

    create_donation(point["id"], 80)

    shelter = create_shelter(
        quantity=40,
        priority="Critical"
    )

    volunteer = create_volunteer(capacity=30)

    response = client.get(
        "/api/smart-match/recommendations"
    )

    assert response.status_code == 200

    result = response.json()

    assert result["totalMatches"] == 1

    match = result["matches"][0]

    assert match["recommendedQuantity"] == 30

    assert match["score"]["totalScore"] == 92.5

    assert match["shelterRequestId"] == shelter["id"]

    assert match["volunteerId"] == volunteer["id"]


def test_exclude_inactive_volunteer(
    client,
    create_point,
    create_donation,
    create_shelter,
    create_volunteer
):

    point = create_point()

    create_donation(point["id"], 80)

    create_shelter(quantity=40)

    create_volunteer(
        capacity=30,
        status="Inactive"
    )

    response = client.get(
        "/api/smart-match/recommendations"
    )

    assert response.status_code == 200

    assert response.json()["matches"] == []


def test_exclude_busy_volunteer(
    client,
    delivery_setup,
    create_claim
):

    response = create_claim(
        **delivery_setup,
        quantity=10
    )

    assert response.status_code == 201

    recommendations = client.get(
        "/api/smart-match/recommendations"
    )

    assert recommendations.status_code == 200

    assert recommendations.json()["matches"] == []


def test_item_type_mismatch(
    client,
    create_point,
    create_donation,
    create_shelter,
    create_volunteer
):

    point = create_point()

    create_donation(
        point["id"],
        80,
        item_type="Blanket"
    )

    create_shelter(
        quantity=40,
        item_type="Jacket"
    )

    create_volunteer()

    response = client.get(
        "/api/smart-match/recommendations"
    )

    assert response.status_code == 200

    assert response.json()["matches"] == []


def test_priority_filter(
    client,
    create_point,
    create_donation,
    create_shelter,
    create_volunteer
):

    point = create_point()

    create_donation(point["id"], 100)

    create_shelter(
        quantity=30,
        priority="Critical"
    )

    create_shelter(
        quantity=30,
        priority="Low"
    )

    create_volunteer()

    response = client.get(

        "/api/smart-match/recommendations",

        params={"priority": "Critical"}

    )

    assert response.status_code == 200

    matches = response.json()["matches"]

    assert len(matches) == 1

    assert matches[0]["priority"] == "Critical"


def test_recommendations_sorted_by_score(
    client,
    create_point,
    create_donation,
    create_shelter,
    create_volunteer
):

    point = create_point()

    create_donation(point["id"], 100)

    create_shelter(quantity=30, priority="Low")

    create_shelter(quantity=30, priority="Critical")

    create_shelter(quantity=30, priority="High")

    create_volunteer()

    response = client.get(
        "/api/smart-match/recommendations"
    )

    assert response.status_code == 200

    matches = response.json()["matches"]

    assert len(matches) == 3

    scores = [
        match["score"]["totalScore"]
        for match in matches
    ]

    assert scores == sorted(
        scores,
        reverse=True
    )

    assert matches[0]["priority"] == "Critical"


def test_claim_recommended_delivery(
    client,
    create_point,
    create_donation,
    create_shelter,
    create_volunteer
):

    point = create_point()

    create_donation(point["id"], 80)

    create_shelter(quantity=40)

    create_volunteer(capacity=30)

    response = client.get(
        "/api/smart-match/recommendations"
    )

    assert response.status_code == 200

    match = response.json()["matches"][0]

    claim = client.post(

        "/api/deliveries/claim",

        json={
            "collectionPointId": match["collectionPointId"],
            "shelterRequestId": match["shelterRequestId"],
            "volunteerId": match["volunteerId"],
            "itemType": match["itemType"],
            "quantity": match["recommendedQuantity"]
        }

    )

    assert claim.status_code == 201, claim.text

    summary = client.get(
        "/api/inventory/summary"
    ).json()

    assert summary["totalAvailable"] == 50

    assert summary["totalReserved"] == 30
