"""
Script test API để kiểm tra server hoạt động đúng không
Chạy script này sau khi server đã được khởi động
"""
import requests
import json

BASE_URL = "http://localhost:8000"

def test_health_check():
    """Test health check endpoint"""
    print("Testing health check...")
    response = requests.get(f"{BASE_URL}/")
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}")
    print()

def test_single_review():
    """Test predict single review"""
    print("Testing single review prediction...")
    data = {
        "review": "Sản phẩm bình thường"
    }
    response = requests.post(f"{BASE_URL}/predict", json=data)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}")
    print()

def test_multiple_reviews():
    """Test predict multiple reviews"""
    print("Testing multiple reviews prediction...")
    data = {
        "reviews": [
            "Sản phẩm bình thường",
            "Hàng chất lượng kém quá, thất vọng",
            "Sản phẩm rất tốt, tôi rất hài lòng"
        ]
    }
    response = requests.post(f"{BASE_URL}/predict/batch", json=data)
    print(f"Status: {response.status_code}")
    print(f"Response: {json.dumps(response.json(), indent=2, ensure_ascii=False)}")
    print()

if __name__ == "__main__":
    try:
        test_health_check()
        test_single_review()
        test_multiple_reviews()
        print("All tests completed!")
    except requests.exceptions.ConnectionError:
        print("Error: Cannot connect to server. Make sure server is running on http://localhost:8000")
    except Exception as e:
        print(f"Error: {e}")

