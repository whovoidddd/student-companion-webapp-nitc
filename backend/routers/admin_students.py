
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr, Field
from models import User, Branch, Subject, Class, TeacherAssignment
from routers.auth import get_db, get_current_admin, password_hash

router = APIRouter()

class TeacherAssignmentRequest(BaseModel):
    teacher_id: int
    subject_id: int
    class_id: int

class TeacherCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

@router.get("/pending-students")
def get_pending_students(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    students = db.scalars(
        select(User)
        .where(
            User.role == "student",
            User.approval_status == "PENDING",
        )
        .order_by(User.id.desc())
    ).all()

    result = []

    for student in students:
        branch = db.get(Branch, student.branch_id)

        result.append({
            "id": student.id,
            "name": student.name,
            "email": student.email,
            "branch_id": student.branch_id,
            "branch_name": branch.name if branch else None,
            "branch_code": branch.branch_code if branch else None,
            "approval_status": student.approval_status,
        })

    return result


@router.patch("/students/{student_id}/approve")
def approve_student(
    student_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    student = db.get(User, student_id)

    if student is None or student.role != "student":
        raise HTTPException(status_code=404, detail="Student not found.")

    if student.approval_status != "PENDING":
        raise HTTPException(
            status_code=400,
            detail="This student is not awaiting approval.",
        )

    student.approval_status = "APPROVED"

    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=500, detail="Could not approve student.")

    return {
        "message": "Student approved successfully.",
        "student_id": student.id,
    }


@router.patch("/students/{student_id}/reject")
def reject_student(
    student_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    student = db.get(User, student_id)

    if student is None or student.role != "student":
        raise HTTPException(status_code=404, detail="Student not found.")

    if student.approval_status != "PENDING":
        raise HTTPException(
            status_code=400,
            detail="This student is not awaiting approval.",
        )

    student.approval_status = "REJECTED"
    student.is_active = False

    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(status_code=500, detail="Could not reject student.")

    return {
        "message": "Student rejected successfully.",
        "student_id": student.id,
    }

@router.post("/teachers", status_code=201)
def create_teacher(
    request: TeacherCreateRequest,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    email = str(request.email).strip().lower()

    existing_user = db.scalar(
        select(User).where(User.email == email)
    )

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists.",
        )

    new_teacher = User(
        name=request.name.strip(),
        email=email,
        password_hash=password_hash.hash(request.password),
        role="teacher",
        is_active=True,
        approval_status="APPROVED",
    )

    try:
        db.add(new_teacher)
        db.commit()
        db.refresh(new_teacher)

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not create teacher account.",
        )

    return {
        "message": "Teacher account created successfully.",
        "teacher": {
            "id": new_teacher.id,
            "name": new_teacher.name,
            "email": new_teacher.email,
            "role": new_teacher.role,
        },
    }


@router.post("/teacher-assignments", status_code=201)
def assign_teacher(
    request: TeacherAssignmentRequest,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    teacher = db.get(User, request.teacher_id)

    if teacher is None or teacher.role != "teacher":
        raise HTTPException(
            status_code=404,
            detail="Teacher not found.",
        )

    if not teacher.is_active:
        raise HTTPException(
            status_code=400,
            detail="Teacher account is inactive.",
        )

    subject = db.get(Subject, request.subject_id)

    if subject is None:
        raise HTTPException(
            status_code=404,
            detail="Subject not found.",
        )

    class_obj = db.get(Class, request.class_id)

    if class_obj is None:
        raise HTTPException(
            status_code=404,
            detail="Class not found.",
        )

    existing_assignment = db.scalar(
        select(TeacherAssignment).where(
            TeacherAssignment.teacher_id == request.teacher_id,
            TeacherAssignment.subject_id == request.subject_id,
            TeacherAssignment.class_id == request.class_id,
        )
    )

    if existing_assignment:
        raise HTTPException(
            status_code=409,
            detail="This teacher is already assigned to this subject and class.",
        )

    assignment = TeacherAssignment(
        teacher_id=request.teacher_id,
        subject_id=request.subject_id,
        class_id=request.class_id,
    )

    try:
        db.add(assignment)
        db.commit()
        db.refresh(assignment)

    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Could not assign teacher.",
        )

    return {
        "message": "Teacher assigned successfully.",
        "assignment_id": assignment.id,
    }
@router.get("/teacher-assignment-options")
def get_teacher_assignment_options(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin),
):
    teachers = db.scalars(
        select(User)
        .where(
            User.role == "teacher",
            User.is_active == True,
        )
        .order_by(User.name)
    ).all()

    subjects = db.scalars(
        select(Subject).order_by(Subject.name)
    ).all()

    classes = db.scalars(
        select(Class).order_by(Class.name)
    ).all()

    return {
        "teachers": [
            {"id": t.id, "name": t.name, "email": t.email}
            for t in teachers
        ],
        "subjects": [
            {
                "id": s.id,
                "name": s.name,
                "subject_code": s.subject_code,
            }
            for s in subjects
        ],
        "classes": [
            {"id": c.id, "name": c.name}
            for c in classes
        ],
    }