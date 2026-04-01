import csv
import os
from datetime import datetime

def mark_attendance(name):
    file_path = "attendance/attendance.csv"

    # Ensure folder exists
    os.makedirs("attendance", exist_ok=True)

    # Create file with header if not exists
    if not os.path.exists(file_path):
        with open(file_path, 'w', newline='') as f:
            writer = csv.writer(f)
            writer.writerow(["Name", "Date", "Time"])

    records = []

    # Read existing records safely
    with open(file_path, 'r') as f:
        reader = csv.reader(f)
        next(reader, None)  # skip header
        for row in reader:
            if row:
                records.append((row[0].lower(), row[1]))  # (name, date)

    # Current date & time
    now = datetime.now()
    date_str = now.strftime("%Y-%m-%d")
    time_str = now.strftime("%H:%M:%S")

    name_lower = name.lower()

    # Check if already marked today
    if (name_lower, date_str) not in records:
        with open(file_path, 'a', newline='') as f:
            writer = csv.writer(f)
            writer.writerow([name, date_str, time_str])

        print(f"✅ Attendance marked for {name} on {date_str}")
    else:
        print(f"⚠️ {name} already marked today")