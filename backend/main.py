from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from models import Base
from database import engine

from routers.auth import router as auth_router
from routers.student import router as student_router
from routers.admin_students import router as admin_students_router
from routers.admin_electives import router as admin_electives_router
from routers.general import router as general_router
from routers.teacher import router as teacher_router

app = FastAPI(title="Student Companion API")
app.include_router(auth_router, prefix="/api")
app.include_router(student_router, prefix="/api")
app.include_router(admin_students_router, prefix="/api/admin")
app.include_router(admin_electives_router, prefix="/api/admin")
app.include_router(general_router)
app.include_router(teacher_router, prefix="/api/teacher")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Create missing tables on startup.
Base.metadata.create_all(bind=engine)