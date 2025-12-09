# Project Setup Guide

## Prerequisites

- Node.js installed
- Python installed
- Android Debug Bridge (adb) installed
- React Native CLI installed

## Installation Steps

### 1. Clone the Project

```bash
git clone <repository-url>
cd <project-directory>
```

### 2. Install Node Modules

```bash
npm install
```

### 3. Setup ADB Reverse

```bash
adb reverse tcp:8000 tcp:8000
```

### 4. Run Python Server

```bash
python main.py
```

### 5. Run React Native App

```bash
npx react-native run-android
```

## Notes

- Ensure your Android device is connected via USB
- Enable USB Debugging on your Android device
- The Python server runs on port 8000
