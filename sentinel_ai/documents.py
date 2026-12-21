from io import BytesIO
import zipfile, subprocess


def extract(data):
    buf = BytesIO(data)
    if data.startswith(b"%PDF-"):
        from pypdf import PdfReader

        pdf = PdfReader(buf, strict=True)
        if len(pdf.pages) > 10:
            raise ValueError()
        pages = [p.extract_text() for p in pdf.pages]
    elif data.startswith(b"PK"):
        from docx import Document

        with zipfile.ZipFile(buf) as z:
            if sum(i.file_size for i in z.infolist()) > 6000000 or any(
                i.lower().endswith(".bin") for i in z.namelist()
            ):
                raise ValueError()
        doc = Document(buf)
        pages = [
            "\n".join(
                [p.text for p in doc.paragraphs]
                + [
                    cell.text
                    for t in doc.tables
                    for row in t.rows
                    for cell in row.cells
                ]
            )
        ]
    elif data.startswith((b"\x89PNG", b"\xff\xd8")):
        from PIL import Image

        im = Image.open(buf)
        if im.width * im.height > 8000000:
            raise ValueError()
        im.verify()
        pages = [
            subprocess.run(
                ["tesseract", "stdin", "stdout"],
                input=data,
                capture_output=True,
                check=True,
                timeout=10,
            ).stdout.decode()
        ]
    else:
        if b"\0" in data:
            raise ValueError()
        pages = [data.decode("utf-8-sig")]
    if not pages or any(not p.strip() or len(p) > 10000 for p in pages):
        raise ValueError()
    return pages
