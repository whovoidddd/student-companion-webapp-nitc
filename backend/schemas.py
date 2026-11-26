
from pydantic import BaseModel, EmailStr, Field


class StudentRegister(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    branch_id: int

class StudentResponse(BaseModel):
    id: int
    name: str
    email: EmailStr
    role: str
    branch_id: int | None = None
    approval_status: str

    model_config = {"from_attributes": True}

class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
