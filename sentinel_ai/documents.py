"""Bounded text extraction. No input files are saved or sent to an AI provider."""
from io import BytesIO
import os
import subprocess
import zipfile
from threading import Lock

MAX_BYTES=5_000_000
MAX_TEXT=100_000
MAX_PAGES=20
_lock=Lock()


class DocumentError(ValueError):
    pass


def ocr(data):
    from PIL import Image, ImageOps
    with Image.open(BytesIO(data)) as image:
        if image.width*image.height>12_000_000:
            raise DocumentError("Use an image smaller than 12 megapixels.")
        image=ImageOps.exif_transpose(image)
        image.thumbnail((2200,2200))
        buf=BytesIO()
        image.convert("RGB").save(buf,format="PNG")
    try:
        result=subprocess.run(["tesseract","stdin","stdout","--psm","6"],
            input=buf.getvalue(),capture_output=True,check=True,timeout=10,
            env={**os.environ,"OMP_THREAD_LIMIT":"1"})
    except FileNotFoundError:
        raise DocumentError("Image recognition is unavailable here. Upload a text PDF, DOCX or TXT file instead.")
    except subprocess.SubprocessError:
        raise DocumentError("Image recognition failed. Try a clearer image or a smaller scan.")
    return result.stdout.decode("utf-8").strip()


def pdf_text(data):
    import pypdfium2 as pdfium
    with pdfium.PdfDocument(data) as doc:
        if len(doc)>MAX_PAGES:
            raise DocumentError("Split your PDF into files of at most 20 pages.")
        pages=[]
        scans=0
        for index in range(len(doc)):
            page=doc[index]
            try:
                textpage=page.get_textpage()
                try:
                    if textpage.count_chars()>MAX_TEXT:
                        raise DocumentError("Split the PDF into smaller sections.")
                    text=textpage.get_text_range().strip()
                finally:textpage.close()
                if not text:
                    scans+=1
                    if scans>5:raise DocumentError("Upload up to five scanned pages at a time.")
                    scale=min(2.5,1900/max(page.get_size()))
                    bitmap=page.render(scale=scale)
                    try:
                        image=BytesIO()
                        bitmap.to_pil().save(image,format="PNG")
                        text=ocr(image.getvalue())
                    finally:bitmap.close()
                pages.append(text)
            finally:page.close()
    return pages


def word_text(data):
    from docx import Document
    with zipfile.ZipFile(BytesIO(data)) as z:
        if len(z.infolist())>500 or sum(i.file_size for i in z.infolist())>16_000_000 or any(i.lower().endswith(".bin") for i in z.namelist()):
            raise DocumentError("Use a smaller DOCX file without macros or embedded programs.")
    doc=Document(BytesIO(data))
    return "\n".join([p.text for p in doc.paragraphs]+[cell.text for t in doc.tables for row in t.rows for cell in row.cells])


def extract(data):
    if not data:raise DocumentError("Choose a file containing text.")
    if len(data)>MAX_BYTES:raise DocumentError("Choose a file of 5 MB or less.")
    # PDFium is not thread-safe. Serialize extraction and bound OCR memory.
    if not _lock.acquire(timeout=3):
        raise DocumentError("Another file is being read. Try again in a moment.")
    try:
        if data.startswith(b"%PDF-"):pages=pdf_text(data)
        elif data.startswith(b"PK"):pages=[word_text(data)]
        elif data.startswith((b"\x89PNG",b"\xff\xd8")):pages=[ocr(data)]
        elif data.startswith((b"\xff\xfe",b"\xfe\xff")):pages=[data.decode("utf-16")]
        elif b"\0" in data:raise DocumentError("Unsupported format. Choose PDF, DOCX, TXT, CSV, PNG or JPEG.")
        else:pages=[data.decode("utf-8-sig")]
    finally:_lock.release()
    if not pages or any(not page.strip() for page in pages):
        raise DocumentError("A page has no readable text. Remove blank pages or upload a clearer scan.")
    if sum(map(len,pages))>MAX_TEXT:
        raise DocumentError("Split the document into sections under 100,000 characters.")
    return pages


def sections(text):
    """Split only at line boundaries so an identifier is not cut in half."""
    chunk=""
    for line in text.splitlines(keepends=True):
        if len(line)>10000:
            # Long single-line paragraphs can still be checked across sentence boundaries.
            import re
            lines=re.split(r"(?<=[.!?])\s+(?=[A-Z])",line)
        else:lines=[line]
        for item in lines:
            if len(item)>10000:
                raise DocumentError("A line is longer than 10,000 characters. Add line breaks and try again.")
            if len(chunk)+len(item)+1>10000:
                if chunk.strip():yield chunk
                chunk=""
            chunk+=item+("\n" if len(lines)>1 and len(item)<10000 else "")
    if chunk.strip():yield chunk
