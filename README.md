# 🌌 Handcraft – 3D Gesture Particle Engine

An interactive, web-based 3D particle simulation engine controlled by real-time hand gestures using **MediaPipe Hands** and **Three.js**. Morph 3D particle formations, scale geometric meshes, and customize vibrant color gradients—all using intuitive hand movements in your browser webcam.

---

## ✨ Features

- **Gesture Control**: Control 3D formations seamlessly through webcam computer vision.
- **8 Dynamic 3D Formations**:
  - 🔮 **Sphere**
  - 🧊 **Cube**
  - 🍩 **Torus**
  - 🧬 **DNA Helix**
  - 🌌 **Galaxy**
  - 🔺 **Pyramid**
  - ⭐ **Star**
  - 💖 **Heart** 
- **Real-Time Color Themes**: Switch between curated gradients (Neon Galaxy, Cyber Teal, Solar Flare, Matrix, Ice Crystal, Inferno) or apply custom color combinations.
- **Custom Shader Rendering**: GPU-accelerated particle shaders with breathing pulses, additive blending, and smooth delta-time physics.
- **Mouse Fallback**: Smooth drag-and-rotate controls if webcam access is unavailable.

---

## 🖐️ Hand Gestures Guide

| Gesture | Action | Visual HUD |
| :--- | :--- | :--- |
| ✋ **Open Palm Movement** | Rotate particle formation & adjust angles | `Rotate & Color` |
| 🤏 **Pinch** *(Thumb + Index)* | Morph to next geometric shape | `Morph Shape` |
| ✊ **Fist** | Expand particle radius outward | `Expanding` |
| ☝️ **1 Finger Extended** | Freeze mesh rotation and particles | `Frozen` |
| ✌️ **Peace Sign** | Cycle to the next shape formation | `Next Shape` |
| 🤟 **Love Sign** | Instantly morph particles into a 3D Heart | `Love Heart` |

---

## 🛠️ Tech Stack

- **Three.js** (WebGL 3D Rendering & Custom Shaders)
- **MediaPipe Hands** (Machine Learning Hand Landmark Detection)
- **HTML5 / Vanilla JavaScript (ES6+)**
- **CSS3** (Glassmorphism HUD, Flexbox/Grid)

---

## 🚀 Quick Start

No complex build steps or node modules required!

1. **Clone the repository**:
   ```bash
   git clone https://github.com/sree-hari-v/Handcraft.git
   cd Handcraft
   ```

2. **Open in browser**:
   - Serve using any static server (e.g. VS Code **Live Server** extension, Python `python -m http.server`, or `npx serve`).
   - Open `http://localhost:5500` (or local port) in Google Chrome, Microsoft Edge, or Firefox.

3. **Grant Camera Permissions**:
   - Allow camera access when prompted to enable AI gesture tracking.

---

## 📜 License

This project is open-source and distributed under the **Apache License, Version 2.0**.
