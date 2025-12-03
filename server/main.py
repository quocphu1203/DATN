"""
FastAPI server cho Sentiment Analysis
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api.routes import router
from utils.model_loader import load_model

app = FastAPI(title="Sentiment Analysis API", version="1.0.0")

# CORS middleware để cho phép frontend gọi API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Trong production nên giới hạn domain cụ thể
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routes
app.include_router(router)


@app.on_event("startup")
async def startup_event():
    """Load model khi server khởi động"""
    try:
        load_model()
    except Exception as e:
        print(f"Error loading model: {e}")
        print("Server will start but prediction endpoints will not work")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
