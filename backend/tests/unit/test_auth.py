def test_customer_can_register_and_read_own_profile(client):
    registration = client.post(
        "/api/v1/auth/register",
        json={
            "name": "  Alex Customer ",
            "email": "ALEX@example.com",
            "password": "StrongPassword123",
            "phoneNumber": "+14155550123",
            "role": "customer",
        },
    )

    assert registration.status_code == 201
    body = registration.json()
    assert body["user"]["name"] == "Alex Customer"
    assert body["user"]["email"] == "alex@example.com"
    assert body["user"]["role"] == "customer"
    assert "hashedPassword" not in body["user"]
    assert body["tokenType"] == "bearer"

    profile = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {body['accessToken']}"},
    )
    assert profile.status_code == 200
    assert profile.json()["id"] == body["user"]["id"]


def test_seller_registration_requires_business_name(client):
    response = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Alex Seller",
            "email": "seller@example.com",
            "password": "StrongPassword123",
            "phoneNumber": "+14155550123",
            "role": "seller",
        },
    )

    assert response.status_code == 422


def test_seller_can_access_seller_route_but_customer_cannot(client):
    seller = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Alex Seller",
            "email": "seller@example.com",
            "password": "StrongPassword123",
            "phoneNumber": "+14155550123",
            "businessName": "Neighborhood Store",
            "role": "seller",
        },
    ).json()
    customer = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Alex Customer",
            "email": "customer@example.com",
            "password": "StrongPassword123",
            "phoneNumber": "+14155550124",
            "role": "customer",
        },
    ).json()

    seller_profile = client.get(
        "/api/v1/sellers/me",
        headers={"Authorization": f"Bearer {seller['accessToken']}"},
    )
    customer_response = client.get(
        "/api/v1/sellers/me",
        headers={"Authorization": f"Bearer {customer['accessToken']}"},
    )

    assert seller_profile.status_code == 200
    assert seller_profile.json()["businessName"] == "Neighborhood Store"
    assert customer_response.status_code == 403


def test_duplicate_email_is_rejected_case_insensitively(client):
    payload = {
        "name": "Alex Customer",
        "email": "alex@example.com",
        "password": "StrongPassword123",
        "phoneNumber": "+14155550123",
    }

    assert client.post("/api/v1/auth/register", json=payload).status_code == 201
    payload["email"] = "ALEX@example.com"
    response = client.post("/api/v1/auth/register", json=payload)

    assert response.status_code == 409


def test_invalid_login_does_not_disclose_account_existence(client):
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "missing@example.com", "password": "wrong-password"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password."
