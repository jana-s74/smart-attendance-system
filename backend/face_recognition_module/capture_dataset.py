import cv2
import os

def capture_images(student_name):
    # Create dataset folder
    path = f"dataset/{student_name}"
    os.makedirs(path, exist_ok=True)

    cap = cv2.VideoCapture(0)
    count = 0

    # Load face detector
    face_cascade = cv2.CascadeClassifier(
        cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
    )

    print("📸 Capturing images...")

    while True:
        ret, frame = cap.read()

        # ✅ Fix 1: Camera safety check
        if not ret or frame is None:
            print("Camera not working ❌")
            break

        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)

        faces = face_cascade.detectMultiScale(
            gray,
            scaleFactor=1.3,
            minNeighbors=5
        )

        for (x, y, w, h) in faces:
            face = frame[y:y+h, x:x+w]

            # ✅ Fix 2: Avoid empty image error
            if face.size == 0:
                continue

            count += 1

            file_name = f"{path}/{count}.jpg"
            cv2.imwrite(file_name, face)

            # Draw rectangle + count
            cv2.rectangle(frame, (x,y), (x+w, y+h), (0,255,0), 2)
            cv2.putText(frame, f"Count: {count}", (10, 30),
                        cv2.FONT_HERSHEY_SIMPLEX, 1, (0,255,0), 2)

        cv2.imshow("Capture Dataset", frame)

        # Stop after 10 images or Enter key
        if cv2.waitKey(1) == 13 or count >= 10:
            break

    cap.release()
    cv2.destroyAllWindows()

    print(f"✅ {count} images saved for {student_name}")


if __name__ == "__main__":
    name = input("Enter student name: ")
    capture_images(name)