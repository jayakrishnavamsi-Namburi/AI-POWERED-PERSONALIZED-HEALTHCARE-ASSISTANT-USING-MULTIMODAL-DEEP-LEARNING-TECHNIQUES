
import os
import re
import csv
from pathlib import Path
from collections import Counter

ROOT = Path(__file__).resolve().parent

SKIP_DIRS = {
    ".git", "__pycache__", "venv", ".venv",
    "xray_all_env", "node_modules"
}

def files_with_extensions(extensions):
    for folder, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]

        for filename in files:
            path = Path(folder) / filename
            if path.suffix.lower() in extensions:
                yield path


def inspect_csv():
    print("\n" + "=" * 65)
    print("DATASET SPLIT VERIFICATION")
    print("=" * 65)

    for file in files_with_extensions({".csv"}):
        try:
            with open(file, "r", encoding="utf-8-sig", newline="") as f:
                reader = csv.DictReader(f)
                rows = list(reader)

            print(f"\nFile: {file.relative_to(ROOT)}")
            print(f"Images / records: {len(rows)}")
            print(f"Columns: {reader.fieldnames}")

            if rows and reader.fieldnames:
                for col in reader.fieldnames:
                    values = Counter(
                        str(row.get(col, "")).strip()
                        for row in rows
                    )

                    if 1 < len(values) <= 30:
                        print(f"  {col} distribution:")
                        for label, count in values.most_common():
                            print(f"    {label}: {count}")

        except Exception as e:
            print(f"Could not read {file.name}: {e}")


def inspect_hyperparameters():
    print("\n" + "=" * 65)
    print("TRAINING HYPERPARAMETERS")
    print("=" * 65)

    patterns = re.compile(
        r"epochs|batch_size|batch|learning_rate|lr\s*=|"
        r"optimizer|weight_decay|scheduler|momentum|"
        r"imgsz|image_size|seed|patience|workers|"
        r"mosaic|degrees|translate|scale",
        re.IGNORECASE
    )

    for file in files_with_extensions(
        {".py", ".yaml", ".yml", ".json", ".toml"}
    ):
        try:
            lines = file.read_text(
                encoding="utf-8", errors="ignore"
            ).splitlines()

            matches = [
                (i + 1, line.strip())
                for i, line in enumerate(lines)
                if patterns.search(line)
            ]

            if matches:
                print(f"\nFile: {file.relative_to(ROOT)}")
                for number, line in matches:
                    print(f"  Line {number}: {line[:200]}")

        except Exception as e:
            print(f"Could not inspect {file.name}: {e}")


def inspect_yolo_yaml():
    print("\n" + "=" * 65)
    print("YOLO DATASET CONFIGURATION")
    print("=" * 65)

    for file in files_with_extensions({".yaml", ".yml"}):
        try:
            content = file.read_text(
                encoding="utf-8", errors="ignore"
            )

            if not any(x in content.lower() for x in
                       ["train:", "val:", "test:", "nc:"]):
                continue

            print(f"\nFile: {file.relative_to(ROOT)}")
            print(content[:5000])

            # Display image counts for configured split paths.
            for split, value in re.findall(
                r"^\s*(train|val|test)\s*:\s*['\"]?([^#\n]+)",
                content,
                re.MULTILINE
            ):
                value = value.strip().strip("'\"")
                folder = (file.parent / value).resolve()

                if folder.exists():
                    count = sum(
                        1 for p in folder.rglob("*")
                        if p.suffix.lower() in
                        {".jpg", ".jpeg", ".png", ".bmp"}
                    )
                    print(f"{split} image count: {count}")
                else:
                    print(f"{split} path: {value} (not resolved)")

        except Exception as e:
            print(f"Error reading {file.name}: {e}")


def main():
    print("X-RAY ALL MODEL - PROJECT AUDIT")
    print("Project:", ROOT)

    print("\nMODEL FILES:")
    for file in sorted(ROOT.glob("*.py")):
        print(" ", file.name)

    inspect_csv()
    inspect_hyperparameters()
    inspect_yolo_yaml()

    print("\n" + "=" * 65)
    print("AUDIT COMPLETED")
    print("=" * 65)


if __name__ == "__main__":
    main()
