
import pyodbc

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from database import test_db_connection
from models import Department, Branch
from routers.auth import get_db

router = APIRouter()


@router.get("/")
def home():
    return {"message": "Student Companion API is running"}


@router.get("/api/health")
def health_check():
    return {"status": "ok"}


@router.get("/api/departments")
def get_departments(db: Session = Depends(get_db)):
    departments = db.execute(
        select(Department)
    ).scalars().all()

    return [
        {"id": department.id, "name": department.name}
        for department in departments
    ]


@router.get("/api/departments/{department_id}/branches")
def get_branches(
    department_id: int,
    db: Session = Depends(get_db)
):
    branches = db.execute(
        select(Branch).where(
            Branch.department_id == department_id
        )
    ).scalars().all()

    return [
        {"id": branch.id, "name": branch.name}
        for branch in branches
    ]


@router.get("/api/db-check")
def db_check():
    try:
        test_db_connection()
        return {"database": "connected"}

    except (SQLAlchemyError, pyodbc.Error) as e:
        raise HTTPException(
            status_code=500,
            detail=f"Database connection failed: {str(e)}"
        )
