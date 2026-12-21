import asyncio
import base64
import io
import unittest

from fastapi import HTTPException
from PIL import Image
from pydantic import ValidationError

from app import TryOnPayload, _decode_image, health, runtime, try_on


class TryOnServiceTests(unittest.TestCase):
    @staticmethod
    def encoded_jpeg() -> str:
        buffer = io.BytesIO()
        Image.new("RGB", (12, 16), "white").save(buffer, format="JPEG")
        return base64.b64encode(buffer.getvalue()).decode("ascii")

    def test_decodes_supported_customer_and_garment_image(self) -> None:
        image = _decode_image(self.encoded_jpeg(), "image/jpeg", "Test image")
        self.assertEqual(image.size, (12, 16))
        self.assertEqual(image.mode, "RGB")

    def test_rejects_mime_types_outside_supported_image_formats(self) -> None:
        with self.assertRaises(HTTPException) as raised:
            _decode_image(self.encoded_jpeg(), "image/gif", "Test image")
        self.assertEqual(raised.exception.status_code, 415)

    def test_rejects_invalid_base64(self) -> None:
        with self.assertRaises(HTTPException) as raised:
            _decode_image("not-base64!", "image/jpeg", "Test image")
        self.assertEqual(raised.exception.status_code, 400)

    def test_accepts_only_model_garment_categories(self) -> None:
        payload = self.encoded_jpeg()
        with self.assertRaises(ValidationError):
            TryOnPayload(
                person_image=payload,
                person_mime_type="image/jpeg",
                garment_image=payload,
                garment_mime_type="image/jpeg",
                category="sarees",
            )

    def test_unloaded_model_returns_service_unavailable_not_a_demo_result(self) -> None:
        runtime.pipeline = None
        status = asyncio.run(health())
        self.assertEqual(status["status"], "unavailable")
        self.assertFalse(status["model_loaded"])
        payload = self.encoded_jpeg()
        request = TryOnPayload(
            person_image=payload,
            person_mime_type="image/jpeg",
            garment_image=payload,
            garment_mime_type="image/jpeg",
            category="tops",
        )
        with self.assertRaises(HTTPException) as raised:
            asyncio.run(try_on(request, None))
        self.assertEqual(raised.exception.status_code, 503)


if __name__ == "__main__":
    unittest.main()
