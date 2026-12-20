"""Create the local reference-table header without distributing personal records."""
from pathlib import Path
from openpyxl import Workbook

COLUMNS = ["Gender", "age", "1_RMS_mean", "1_MF_mean", "1_MNF_mean",
           "2_RMS_mean", "2_MF_mean", "2_MNF_mean"]

def create(path):
    book = Workbook()
    book.active.append(COLUMNS)
    with Path(path).open("xb") as stream:
        book.save(stream)

if __name__ == "__main__":
    create(Path(__file__).with_name("Features.xlsx"))
