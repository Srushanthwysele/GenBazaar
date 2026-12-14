from fastapi import APIRouter, Depends

from src.middleware.auth import require_roles
from src.models.user import User, UserRole
from src.modules.auth.schemas import UserResponse


router = APIRouter(prefix="/sellers", tags=["sellers"])


@router.get("/me", response_model=UserResponse)
def read_seller_profile(
    seller: User = Depends(require_roles(UserRole.SELLER)),
) -> User:
    return seller
