"""Generates encrypted PDF fixtures for the PDF security tests.

The files are encrypted by pypdf, independently of the TypeScript code, so
the tests check our decryption against another implementation. Run it again
only when fixtures are added:

    python scripts/pdf_fixtures.py

It writes src/lib/pdf/__fixtures__/*.pdf and the images used by the
image-to-PDF tests, which are committed so the test suite itself needs no
Python.
"""

from pathlib import Path

from PIL import Image
from pypdf import PdfWriter
from pypdf.annotations import Link, Text
from pypdf.constants import UserAccessPermissions as Perm
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject

OUT = Path(__file__).resolve().parent.parent / "src" / "lib" / "pdf" / "__fixtures__"

# Literal strings with parentheses and a backslash, and UTF-16 text, so a
# decryptor that keeps decrypted bytes unescaped would corrupt them.
TITLE = "Rapor (taslak) \\ 1) Şişli"
AUTHOR = "Ayşe Yılmaz"
OUTLINE = "1) Giriş"
NOTE = "Not: (önemli"
URI = "https://example.org/a(b"


def build(algorithm: str, user: str, owner: str, permissions: int) -> PdfWriter:
    writer = PdfWriter()
    font = writer._add_object(
        DictionaryObject(
            {
                NameObject("/Type"): NameObject("/Font"),
                NameObject("/Subtype"): NameObject("/Type1"),
                NameObject("/BaseFont"): NameObject("/Helvetica"),
            }
        )
    )
    for n in (1, 2):
        page = writer.add_blank_page(595, 842)
        page[NameObject("/Resources")] = DictionaryObject(
            {NameObject("/Font"): DictionaryObject({NameObject("/F1"): font})}
        )
        content = DecodedStreamObject()
        content.set_data(f"BT /F1 24 Tf 72 720 Td (Page {n} secret text) Tj ET".encode("ascii"))
        page[NameObject("/Contents")] = writer._add_object(content)
    writer.add_metadata({"/Title": TITLE, "/Author": AUTHOR})
    writer.add_outline_item(OUTLINE, 0)
    writer.add_annotation(0, Text(text=NOTE, rect=(72, 600, 92, 620)))
    writer.add_annotation(0, Link(rect=(72, 700, 300, 740), url=URI))
    writer.encrypt(user_password=user, owner_password=owner, algorithm=algorithm, permissions_flag=permissions)
    return writer


# Pillow's transforms from stored to displayed pixels for each EXIF orientation.
EXIF_TO_DISPLAY = {
    2: Image.Transpose.FLIP_LEFT_RIGHT,
    3: Image.Transpose.ROTATE_180,
    4: Image.Transpose.FLIP_TOP_BOTTOM,
    5: Image.Transpose.TRANSPOSE,
    6: Image.Transpose.ROTATE_270,
    7: Image.Transpose.TRANSVERSE,
    8: Image.Transpose.ROTATE_90,
}
INVERSE = {Image.Transpose.ROTATE_270: Image.Transpose.ROTATE_90, Image.Transpose.ROTATE_90: Image.Transpose.ROTATE_270}


def quadrants(width: int, height: int) -> Image.Image:
    """Red, green / blue, yellow quadrants: any turn or mirror is visible."""
    image = Image.new("RGB", (width, height))
    colours = [(220, 30, 30), (30, 200, 30), (30, 30, 220), (230, 220, 30)]
    for y in range(height):
        for x in range(width):
            image.putpixel((x, y), colours[(2 if y >= height // 2 else 0) + (1 if x >= width // 2 else 0)])
    return image


def images() -> None:
    shown = quadrants(60, 40)
    for orientation in range(1, 9):
        stored = shown
        if orientation in EXIF_TO_DISPLAY:
            method = EXIF_TO_DISPLAY[orientation]
            stored = shown.transpose(INVERSE.get(method, method))
        exif = Image.Exif()
        exif[0x0112] = orientation
        stored.save(OUT / f"orient-{orientation}.jpg", quality=95, exif=exif.tobytes())
    # Resolution recorded in the file: 300 dpi, so 600 px are 2 inches.
    quadrants(600, 300).save(OUT / "dpi-300.jpg", quality=80, dpi=(300, 300))
    quadrants(150, 300).save(OUT / "dpi-150.png", dpi=(150, 150))
    print("wrote images")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    everything = Perm.all()
    no_print = everything & ~Perm.PRINT & ~Perm.PRINT_TO_REPRESENTATION
    cases = {
        "aes256.pdf": ("AES-256", "kullanıcı", "sahip-1", everything),
        "aes128.pdf": ("AES-128", "parola", "sahip-2", everything),
        "rc4-128.pdf": ("RC4-128", "parola", "sahip-3", everything),
        # Opens without a password; only the permissions are restricted.
        "restricted.pdf": ("AES-256", "", "sahip-4", no_print),
    }
    for name, (algorithm, user, owner, permissions) in cases.items():
        with open(OUT / name, "wb") as fh:
            build(algorithm, user, owner, permissions).write(fh)
        print("wrote", name)
    images()


if __name__ == "__main__":
    main()
