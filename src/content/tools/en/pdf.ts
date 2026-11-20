import type { ToolContentMap } from "../types";

// PDF tools. Everything runs in the browser; the copy says so and is plain
// about the limits of each tool.

export const enPdf: ToolContentMap = {
  "merge-pdf": {
    name: "Merge PDF",
    title: "Merge PDF Files Into One (Free, No Upload)",
    description:
      "Combine several PDF files into one in the order you choose. Files are processed in your browser and never uploaded; there is no quality loss.",
    summary: "Combine several PDFs into one",
    intro:
      "Drop your PDF files, set their order and download a single file. Pages are copied without recompression, so text, images and fonts stay exactly as they were.",
    howTo: [
      "Drag PDF files onto the drop area or add them with 'Choose files'.",
      "Put the files in order by dragging them or with the arrow buttons.",
      "Press 'Merge PDFs'.",
      "Download the merged file.",
    ],
    sections: [
      {
        heading: "When it helps",
        bullets: [
          "Collecting thesis chapters, the cover and appendices into one file.",
          "Turning scanned documents into a single application file.",
          "Joining invoices, receipts or contract attachments.",
        ],
      },
      {
        heading: "Good to know",
        paragraphs: [
          "Merging is lossless: page content is not changed and the output is about the sum of the input sizes. Open password-protected files with 'Unlock PDF' before adding them. Bookmarks (the outline tree) are not carried over to the merged file.",
        ],
      },
    ],
    faq: [
      {
        q: "Are my files uploaded to a server?",
        a: "No. Merging happens entirely in your browser and the files never leave your device. The tool keeps working even if you go offline.",
      },
      {
        q: "How many files can I merge? Is there a size limit?",
        a: "There is no fixed limit. Your device's memory sets the ceiling; dozens of files with hundreds of pages merge without trouble on a desktop computer.",
      },
      {
        q: "Can I merge only certain pages?",
        a: "Pull the pages you want with 'Extract PDF pages' first, then merge them here. For page-level control, use 'Organize PDF pages'.",
      },
    ],
    keywords: ["combine", "join", "append", "merge", "single file"],
  },

  "split-pdf": {
    name: "Split PDF",
    title: "Split PDF: Separate Pages or Split by Range",
    description:
      "Split a PDF into page ranges, equal parts or single pages. Results download as a ZIP. Your file is not uploaded.",
    summary: "Split by range, part or page",
    intro:
      "Cut a PDF wherever you like to get several files: ranges you define, a new file every N pages, or every page on its own.",
    howTo: [
      "Choose your PDF file.",
      "Pick a method: page ranges (1-3, 4-10), every N pages, or separate every page.",
      "Press 'Split PDF'.",
      "Download the parts one by one or as a ZIP file.",
    ],
    sections: [
      {
        heading: "Writing ranges",
        bullets: [
          "1-5 → one file with pages one to five.",
          "1-5, 6-12 → two separate files.",
          "8- → from page eight to the end.",
          "3 → page three only.",
        ],
        paragraphs: ["Each range becomes its own PDF. Separate as many ranges as you need with commas."],
      },
    ],
    faq: [
      {
        q: "Do the split files lose quality?",
        a: "No. Pages are copied without being re-rendered; text stays selectable and images keep their resolution.",
      },
      {
        q: "Can I save a single page as its own file?",
        a: "Yes. Type only that page number in the range field, or use 'Extract PDF pages'.",
      },
    ],
    keywords: ["split", "separate", "divide", "break apart"],
  },

  "organize-pdf": {
    name: "Organize PDF pages",
    title: "Organize PDF Pages: Reorder, Delete, Rotate, Duplicate",
    description:
      "Reorder PDF pages by dragging thumbnails, and delete, rotate or duplicate them. Runs in your browser; nothing is uploaded.",
    summary: "Drag to reorder, delete, rotate",
    intro:
      "See every page as a thumbnail and rebuild the document: drag pages to move them, delete the ones you do not need, rotate the sideways ones and duplicate where useful.",
    howTo: [
      "Choose your PDF file; page thumbnails load.",
      "Drag pages and drop them in their new position.",
      "Use the buttons on a page to rotate, duplicate or delete it.",
      "Press 'Apply changes' and download the new PDF.",
    ],
    sections: [
      {
        heading: "What you can do",
        bullets: [
          "Fix pages that were scanned in the wrong order.",
          "Remove blank or unnecessary pages.",
          "Rotate individual pages by 90°.",
          "Duplicate a page (a blank form page, for example).",
          "Reverse the order of all pages with one click.",
        ],
      },
    ],
    faq: [
      {
        q: "Does it work on touch screens?",
        a: "Yes. On phones and tablets, press and hold a page, then drag. Pages can also be reordered with the keyboard.",
      },
      {
        q: "Does it slow down with long files?",
        a: "Thumbnails are rendered only as they come into view, so files with a few hundred pages are comfortable to edit.",
      },
    ],
    keywords: ["reorder", "rearrange", "move pages", "organize", "sort pages"],
  },

  "rotate-pdf": {
    name: "Rotate PDF",
    title: "Rotate PDF Pages Permanently",
    description:
      "Rotate PDF pages by 90°, 180° or 270° and save the change permanently. Turn every page or only the ones you select.",
    summary: "Rotate pages by 90° / 180°",
    intro:
      "Fix pages that were scanned sideways or upside down. The rotation is saved into the file, so the document opens the right way up for everyone.",
    howTo: [
      "Choose your PDF file.",
      "Rotate all pages together or use the button on individual pages.",
      "Press 'Apply rotation' and download the file.",
    ],
    sections: [
      {
        heading: "How it works",
        paragraphs: [
          "Page content is not re-rendered; only the page's display orientation is changed. That is why the operation is instant and lossless.",
        ],
      },
    ],
    faq: [
      {
        q: "Can I rotate only the landscape pages?",
        a: "Yes. 'Select landscape pages' marks them, and you can then rotate the selection.",
      },
    ],
    keywords: ["turn", "flip", "rotate", "landscape portrait"],
  },

  "delete-pages": {
    name: "Delete PDF pages",
    title: "Delete Pages From a PDF",
    description:
      "Remove unwanted pages from a PDF by clicking thumbnails or typing page numbers. The file is processed in your browser.",
    summary: "Remove unwanted pages",
    intro:
      "Take blank pages, ad pages or sections you do not want to share out of a document. Pick the pages from the thumbnails or type their numbers.",
    howTo: [
      "Choose your PDF file.",
      "Click the pages to delete or type their numbers (2, 5-7).",
      "Press 'Delete selected pages' and download the new file.",
    ],
    sections: [
      {
        heading: "Good to know",
        paragraphs: [
          "The remaining pages are copied without recompression. Your original file is untouched; the deletion applies to the new copy you download.",
        ],
      },
    ],
    faq: [
      {
        q: "What if I select the wrong page?",
        a: "Click the page again to deselect it before downloading. Afterwards you still have the original file, so you can simply start over.",
      },
    ],
    keywords: ["remove pages", "delete", "drop pages"],
  },

  "extract-pages": {
    name: "Extract PDF pages",
    title: "Extract Pages From a PDF Into a New File",
    description:
      "Pull the pages you select out of a PDF and save them as a new file. Select pages by clicking or by typing ranges.",
    summary: "New PDF from selected pages",
    intro:
      "Take only the pages you need from a long document: one chapter of an article, the summary pages of a report, or a single signed page.",
    howTo: [
      "Choose your PDF file.",
      "Click the pages you want or type a range (3-8, 12).",
      "Press 'Extract pages' and download the new file.",
    ],
    sections: [
      {
        heading: "How it differs from splitting",
        paragraphs: [
          "'Split PDF' turns a document into several files. This tool gathers the pages you select into one new file, in the order you type them.",
        ],
      },
    ],
    faq: [
      {
        q: "Can I extract pages in a different order?",
        a: "Yes. Type the pages in the order you want in the range field (10, 1-3); the new file follows that order.",
      },
    ],
    keywords: ["extract", "pull pages", "save pages", "pick pages"],
  },

  "crop-pdf": {
    name: "Crop PDF",
    title: "Crop PDF: Trim Page Margins",
    description:
      "Trim the margins of PDF pages. Set the crop area on a preview and apply it to every page or only the ones you choose.",
    summary: "Trim page margins",
    intro:
      "Cut wide margins, scan shadows along the edges or parts of the page you do not need. You set the crop area by dragging on the preview.",
    howTo: [
      "Choose your PDF file.",
      "Drag the edges of the frame on the preview or enter the margins in millimetres.",
      "Choose whether to apply the crop to all pages or only the current one.",
      "Press 'Crop' and download the file.",
    ],
    sections: [
      {
        heading: "Good to know",
        paragraphs: [
          "Cropping changes the visible area of the page (its CropBox); content in the cropped region is hidden, not deleted from the file. Do not hide confidential information this way. Cover it with the white box in the editor instead, then turn the pages into images with strong compression.",
        ],
      },
    ],
    faq: [
      {
        q: "Can I trim margins for an e-reader?",
        a: "Yes, that is the most common use. With the margins gone, the text appears larger on a small screen.",
      },
    ],
    keywords: ["crop", "trim", "margins", "cut"],
  },

  "pdf-to-image": {
    name: "PDF to JPG",
    title: "Convert PDF to JPG (and PNG)",
    description:
      "Convert PDF pages to high-resolution JPG or PNG images. Choose the resolution and download all pages as a ZIP. Nothing is uploaded.",
    summary: "Turn pages into JPG or PNG",
    intro:
      "Turns each PDF page into a separate image. Use it to put pages in slides, on social media or into forms that ask for an image.",
    howTo: [
      "Choose your PDF file.",
      "Pick the format (JPG or PNG) and the resolution (72, 150 or 300 DPI).",
      "Convert all pages or only the ones you select.",
      "Download the images one by one or as a ZIP file.",
    ],
    sections: [
      {
        heading: "Which setting to choose",
        bullets: [
          "JPG: for photo-heavy pages and small files.",
          "PNG: for crisp edges on text, drawings and tables; files are larger.",
          "72 DPI is for screens, 150 DPI for general use, 300 DPI for print.",
        ],
      },
    ],
    faq: [
      {
        q: "Why are the images blurry?",
        a: "Raise the resolution. At 300 DPI an A4 page is about 2480 × 3508 pixels, which is print quality.",
      },
      {
        q: "Can I extract the images inside a PDF separately?",
        a: "This tool converts whole pages. To get one picture from a page, convert the page and crop the image.",
      },
    ],
    keywords: ["pdf jpg", "pdf png", "pdf image", "pdf to jpg", "pdf to png", "picture"],
  },

  "image-to-pdf": {
    name: "JPG to PDF",
    title: "Convert JPG to PDF: Turn Images Into a PDF",
    description:
      "Convert JPG, PNG and WebP images into a single PDF. Choose page size, orientation and margin, and reorder the images. Files are not uploaded.",
    summary: "Gather images into one PDF",
    intro:
      "Combine document photos taken with your phone, or scanned pages, into one PDF. Each image becomes a page.",
    howTo: [
      "Drag images onto the drop area or choose them (JPG, PNG, WebP).",
      "Drag to put them in order.",
      "Pick the page size (fit to image, A4, Letter), orientation and margin.",
      "Press 'Create PDF' and download the file.",
    ],
    sections: [
      {
        heading: "Page size options",
        bullets: [
          "Fit to image: each page takes the size of its image, with no margin.",
          "A4 or Letter: the image is placed on the page with its proportions intact; suited to official applications.",
          "With orientation set to 'automatic', landscape images go on landscape pages.",
        ],
      },
    ],
    faq: [
      {
        q: "Does image quality drop?",
        a: "No. JPG and PNG files are embedded in the PDF without recompression. To reduce the file size, run 'Compress PDF' afterwards.",
      },
      {
        q: "My phone photos come out sideways. What should I do?",
        a: "The photo's orientation data is applied automatically. If a page still ends up sideways, fix it with 'Rotate PDF' after creating the file.",
      },
    ],
    keywords: ["jpg pdf", "png pdf", "image pdf", "photo pdf", "jpg to pdf", "picture to pdf"],
  },

  "pdf-to-text": {
    name: "PDF to text",
    title: "Extract Text From PDF (PDF to TXT)",
    description:
      "Extract the text of a PDF, then copy it or download it as TXT. Separated page by page. Nothing is uploaded.",
    summary: "Copy the text or download TXT",
    intro:
      "Returns the text inside a PDF as plain text. Use it to quote, to move text into another program or to count words.",
    howTo: [
      "Choose your PDF file.",
      "The text is extracted page by page and shown in the preview.",
      "Copy it to the clipboard or download it as a TXT file.",
    ],
    sections: [
      {
        heading: "Good to know",
        paragraphs: [
          "The tool reads the text layer embedded in the PDF. Scanned documents have no text layer, because their pages are really photographs; use the OCR tool for those.",
          "On multi-column pages and in tables, the line order can differ from the original layout.",
        ],
      },
    ],
    faq: [
      {
        q: "Why do some characters come out wrong?",
        a: "Some PDFs have fonts with an incomplete character map, and their text cannot be copied correctly by any program. Re-reading the page with the OCR tool gives the right result.",
      },
      {
        q: "No text came out at all. Why?",
        a: "The file is most likely a scanned document. The OCR tool recognises the writing in the image and turns it into text.",
      },
    ],
    keywords: ["pdf text", "pdf txt", "copy text", "extract text", "pdf to text"],
  },

  "pdf-to-word": {
    name: "PDF to Word",
    title: "Convert PDF to Word (DOCX) — Experimental",
    description:
      "Turn the text of a PDF into an editable Word (DOCX) document. Headings and paragraphs are kept; the conversion runs in your browser and nothing is uploaded.",
    summary: "Make the text an editable DOCX",
    intro:
      "Splits the text of a PDF into paragraphs and headings and builds a DOCX file you can edit in Word. It works well for text-heavy documents.",
    howTo: [
      "Choose your PDF file.",
      "Press 'Convert to Word'.",
      "Download the DOCX and open it in Word, LibreOffice or Google Docs.",
    ],
    sections: [
      {
        heading: "Limits of this tool",
        paragraphs: [
          "The conversion happens in the browser, from the text layer. The goal is editable text; it does not reproduce the look of the page.",
        ],
        bullets: [
          "Kept: paragraphs, heading levels, bold and italic text, page breaks.",
          "Not kept: images, tables, multi-column layout, headers and footers, footnote links, the original fonts.",
          "Scanned PDFs have no text layer, so run the OCR tool first.",
        ],
      },
    ],
    faq: [
      {
        q: "Why do tables come out broken?",
        a: "The PDF format does not store table structure; it only knows where text sits on the page. Rebuilding a table reliably takes heavier server-side processing. This tool carries table cells over as lines of text.",
      },
      {
        q: "What if I need the exact same layout?",
        a: "If you do not need to edit the document, keep it as a PDF and add text on top with 'Edit PDF'. Full conversion that keeps formatting will come with a later server-based version.",
      },
    ],
    keywords: ["pdf word", "pdf docx", "pdf to word", "editable"],
  },

  "ocr-pdf": {
    name: "OCR PDF (text from scans)",
    title: "OCR PDF: Extract Text From Scanned PDFs and Images — Experimental",
    description:
      "Turn the writing in scanned PDFs and images into text with optical character recognition. English and Turkish; searchable PDF and TXT output. Nothing is uploaded.",
    summary: "Turn a scanned page into text",
    intro:
      "Recognises the writing in documents that came from a scanner or a phone camera. You get the result as plain text or as a PDF you can search and select text in.",
    howTo: [
      "Choose the scanned PDF or image (JPG, PNG).",
      "Pick the document's language: English, Turkish or both.",
      "Press 'Recognise text'; the language data downloads on first use.",
      "Copy the text, or download it as TXT or as a searchable PDF.",
    ],
    sections: [
      {
        heading: "For good results",
        bullets: [
          "Scan at 200 DPI or more, ideally 300.",
          "Keep the page flat, the text horizontal and the background clean; accuracy drops on skewed photos.",
          "Choose the right language: letters such as ş, ğ and ı are misread if a Turkish document is read as English.",
        ],
      },
      {
        heading: "Limits of this tool",
        paragraphs: [
          "Recognition runs in your browser, so it takes a few seconds per page and long documents take time. Handwriting is not recognised. Text order can get mixed up in tables and multi-column pages. Review the result before you use it.",
        ],
      },
    ],
    faq: [
      {
        q: "What is a searchable PDF?",
        a: "The image of the page is kept as it is and an invisible text layer is added on top. You can then search the document with Ctrl+F and select and copy its text.",
      },
      {
        q: "Is my document sent over the internet?",
        a: "No. Only the recognition engine and the language data are downloaded; your document is processed on your device.",
      },
    ],
    keywords: ["ocr", "scanned pdf", "image to text", "text recognition", "searchable pdf"],
  },

  "edit-pdf": {
    name: "Edit PDF",
    title: "Edit PDF: Change Existing Text, Add Images and Drawings",
    description:
      "Change or delete the text already in a PDF, add text, images and drawings, and highlight. The file is edited in your browser and never uploaded.",
    summary: "Change text, add text and images",
    intro:
      "Correct the text of a PDF in place, or add new content on top of its pages: change a date or a name, fill in a form, leave a note, highlight important lines.",
    howTo: [
      "Choose your PDF file; the pages open in the editor.",
      "To change existing writing, click it with the 'Edit text' tool and type; empty it to delete it.",
      "For new content, pick add text, draw, rectangle, highlight, white box or image from the toolbar, then click or drag on the page.",
      "Press 'Save and download'.",
    ],
    sections: [
      {
        heading: "Tools",
        bullets: [
          "Edit text: click writing on the page to change or delete it in place; its typeface, size, colour and position are kept.",
          "Add text: an Arial-like or Times-like typeface, with size and colour; accented and Turkish characters are fully supported.",
          "Draw: freehand lines with adjustable width and colour.",
          "Rectangle and highlight: an outline or a highlighter-pen mark.",
          "White box: cover an area so you can type over it.",
          "Image: add a logo, a stamp or a photo.",
        ],
      },
      {
        heading: "Changing existing text",
        paragraphs: [
          "The 'Edit text' tool rewrites only what changed: the rest of the line and everything else on the page stay where they were. Text you change or delete is really removed from the file, and the preview in the editor is the file that will be saved.",
          "New letters are written in the document's own typeface. When the typeface is embedded with only the letters the document used and one you type is missing, that word is written in a similar typeface (Arial-like or Times-like) at the same size and colour. Changes stay within the line: longer text can run over what is next to it, and paragraphs are not reflowed.",
        ],
      },
      {
        heading: "Good to know",
        paragraphs: [
          "Text on scanned pages is a picture and cannot be edited; cover it with a white box and type the new text instead. The original text under a white box stays in the file; if you are covering confidential information, turn the pages into images with strong compression afterwards.",
        ],
      },
    ],
    faq: [
      {
        q: "Can I change text that is already in the PDF?",
        a: "Yes. Click it with the 'Edit text' tool and change or delete it. The typeface, size, colour and position are kept; letters the document's typeface lacks are written in a similar typeface. Text on scanned pages is a picture, so it cannot be changed this way.",
      },
      {
        q: "Will the text I add look right on another computer?",
        a: "Yes. The typeface you use is embedded in the file, so the document looks the same on every device and printer.",
      },
      {
        q: "Can I fill in PDF forms?",
        a: "Yes. Type into empty fields with the add text tool and tick checkboxes with the drawing tool.",
      },
    ],
    keywords: ["edit pdf text", "change text in pdf", "delete text from pdf", "write on pdf", "fill pdf form", "annotate", "edit"],
  },

  "sign-pdf": {
    name: "Sign PDF",
    title: "Sign a PDF: Draw, Type or Upload Your Signature",
    description:
      "Add your signature to PDF documents: draw it with a mouse or finger, type your name in a handwriting style, or upload an image. The file stays on your device.",
    summary: "Draw your signature and place it",
    intro:
      "Sign a document without printing and scanning it. Create your signature once, place it on the pages you want, adjust its size and download the signed PDF.",
    howTo: [
      "Choose your PDF file.",
      "Press 'Add signature', then draw it, type it or upload it as an image.",
      "Drag the signature into place and resize it. Use the text tool to add a date or name if needed.",
      "Press 'Save and download'.",
    ],
    sections: [
      {
        heading: "About legal validity",
        paragraphs: [
          "This tool adds an image of your signature to the document, the equivalent of a scanned handwritten signature. It is not a certificate-based digital signature (such as a qualified electronic signature under eIDAS). Whether a signature image is accepted depends on the transaction and the jurisdiction; use a certified e-signature service where the law requires one.",
        ],
      },
      {
        heading: "Privacy",
        paragraphs: [
          "Your signature and document are not sent to a server. The signature image is held only in your browser's memory and is discarded when you close the page.",
        ],
      },
    ],
    faq: [
      {
        q: "Can I sign with my finger on a phone?",
        a: "Yes. The drawing area supports touch screens and styluses.",
      },
      {
        q: "My signature image has a white background. Can it be transparent?",
        a: "Tick 'remove white background' when uploading; the paper background of a photographed signature is made transparent.",
      },
    ],
    keywords: ["signature", "sign", "esign", "add signature", "stamp"],
  },

  "watermark-pdf": {
    name: "Add watermark to PDF",
    title: "Add a Watermark to a PDF: Text or Logo",
    description:
      "Add a text or image watermark to PDF pages. Adjust opacity, angle, size and position, and apply it to all pages or a range.",
    summary: "Text or logo watermark",
    intro:
      "Stamp your documents with a text such as 'DRAFT' or 'CONFIDENTIAL', or with your logo. Adjust the look in the preview and apply it to every page.",
    howTo: [
      "Choose your PDF file.",
      "Pick the watermark type: text or image.",
      "Adjust opacity, angle, size and position (centered or tiled).",
      "Press 'Add watermark' and download the file.",
    ],
    sections: [
      {
        heading: "Options",
        bullets: [
          "Text watermark: wording, colour, size and angle; accented characters are supported.",
          "Image watermark: a PNG or JPG logo; a transparent PNG works best.",
          "Position: one watermark in the middle of the page, or tiled across it.",
          "Page range: all pages or the range you type.",
        ],
      },
    ],
    faq: [
      {
        q: "Can the watermark be removed later?",
        a: "The watermark is added to the page content and can be removed with advanced PDF editors. To make that harder, turn the pages into images with strong compression after adding it.",
      },
    ],
    keywords: ["watermark", "draft", "add logo", "stamp"],
  },

  "page-numbers": {
    name: "Add page numbers to PDF",
    title: "Add Page Numbers to a PDF",
    description:
      "Add page numbers to your PDF. Choose position, format, starting number and font size, and skip the cover page. Made for theses and reports.",
    summary: "Choose position, format and start",
    intro:
      "Number merged documents, theses and reports in one step. You decide where the number goes, how it looks and on which page it starts.",
    howTo: [
      "Choose your PDF file.",
      "Pick the position: bottom or top; left, centre or right.",
      "Set the format ('1', '1 / 20', 'Page 1'), the starting number and the page where numbering begins.",
      "Press 'Add numbers' and download the file.",
    ],
    sections: [
      {
        heading: "A tip for theses",
        paragraphs: [
          "Cover and approval pages are not numbered. Use 'start numbering at page' to skip the first pages and 'starting number' to choose where the count begins. Roman numerals (i, ii, iii) are available for front matter.",
        ],
      },
    ],
    faq: [
      {
        q: "Will the number overlap the page content?",
        a: "The number is placed in the margin. Adjust its distance from the edge to avoid existing headers and footers.",
      },
      {
        q: "Is it placed correctly on landscape pages?",
        a: "Yes. The position is calculated from each page's own size and orientation.",
      },
    ],
    keywords: ["page numbers", "numbering", "pagination"],
  },

  "pdf-metadata": {
    name: "Edit PDF metadata",
    title: "Edit PDF Metadata: Title, Author, Keywords",
    description:
      "View, edit or clear the title, author, subject and keywords of a PDF. The file is processed in your browser.",
    summary: "Title, author, keywords",
    intro:
      "PDF files carry information you do not see on the page but which readers and search engines use. This tool lets you view it, correct it or remove it before sharing.",
    howTo: [
      "Choose your PDF file; its current metadata is shown.",
      "Edit the title, author, subject and keywords, or press 'Clear all'.",
      "Press 'Save' and download the file.",
    ],
    sections: [
      {
        heading: "Why it matters",
        bullets: [
          "Academic repositories and Google Scholar read a paper's title and author from the metadata.",
          "Browser tabs and PDF readers show the title instead of the file name.",
          "Metadata can hold your computer user name or the software you used; clearing it before sharing protects your privacy.",
        ],
      },
    ],
    faq: [
      {
        q: "Does clearing metadata make the document anonymous?",
        a: "It removes the document information (title, author, producing software, dates). Names in the page content, comments and embedded files are not affected; for blind review, check the text too.",
      },
    ],
    keywords: ["metadata", "author", "pdf properties", "title", "document info"],
  },

  "compress-pdf": {
    name: "Compress PDF",
    title: "Compress PDF: Reduce File Size",
    description:
      "Reduce the size of a PDF. Choose lossless light compression or strong compression that downsizes images, and see the size before and after. Nothing is uploaded.",
    summary: "Reduce file size",
    intro:
      "Shrink PDFs that exceed an email attachment limit or the size limit of an application system. Pick the method that suits your document and see the saving before you download.",
    howTo: [
      "Choose your PDF file.",
      "Pick a level: light (lossless) or strong (screen, e-book or print quality).",
      "Press 'Compress'; the new size and the saving are shown.",
      "Download the file if you are happy with it, or try another level.",
    ],
    sections: [
      {
        heading: "The difference between the two methods",
        bullets: [
          "Light compression: reorganises the file's internal structure. Text stays selectable and the look does not change; the saving is usually 5–20%.",
          "Strong compression: turns every page into an image at the resolution you choose. It shrinks scanned documents and photo-heavy files by 50–90%.",
        ],
        paragraphs: [
          "After strong compression, text can no longer be selected or searched and links stop working. For text-heavy documents (a thesis exported from Word, for example) it can make the file larger; the tool warns you and suggests the light method.",
        ],
      },
    ],
    faq: [
      {
        q: "Which level should I choose?",
        a: "For scanned documents or files with photos, the 'e-book' level of strong compression (150 DPI) is a good balance. If the text must stay selectable, use light compression.",
      },
      {
        q: "Why did the file not get smaller?",
        a: "It may already be well compressed, or embedded fonts make up most of its size. The saving is limited for text documents without photos.",
      },
    ],
    keywords: ["compress", "shrink", "reduce size", "smaller pdf", "optimize"],
  },

  "protect-pdf": {
    name: "Protect PDF",
    title: "Password Protect a PDF (AES-256)",
    description:
      "Encrypt your PDF with a password. Open password plus printing and copying restrictions, with AES-256 encryption. Your password and file never leave your device.",
    summary: "Password and permissions",
    intro:
      "Protect documents that hold personal data before sharing them. You can require a password to open the file and restrict printing and copying.",
    howTo: [
      "Choose your PDF file.",
      "Enter the open password and confirm it.",
      "Optionally restrict printing, copying and editing.",
      "Press 'Protect' and download the protected file.",
    ],
    sections: [
      {
        heading: "How it protects",
        paragraphs: [
          "The file content is encrypted with AES-256 and cannot be read without the password. The password is not stored in the file or sent anywhere. If you forget it there is no way to open the file, so keep your original.",
        ],
        bullets: [
          "Choose a strong password: at least 12 characters, a phrase that cannot be guessed.",
          "Do not send the password in the same email as the file.",
          "Permission restrictions (printing, copying) rely on the PDF reader honouring them; the real protection is the open password.",
        ],
      },
    ],
    faq: [
      {
        q: "Will the protected file open in every program?",
        a: "AES-256 is supported by Adobe Acrobat, the PDF viewers built into browsers and all current readers. Very old software from before 2008 may not open it.",
      },
      {
        q: "Can you see my password?",
        a: "No. Encryption happens in your browser; neither the password nor the file is sent to a server.",
      },
    ],
    keywords: ["encrypt", "password", "protect", "lock", "secure"],
  },

  "unlock-pdf": {
    name: "Unlock PDF",
    title: "Unlock PDF: Remove the Password and Restrictions",
    description:
      "Remove the password and the printing and copying restrictions from a PDF whose password you know. It runs in your browser; nothing is uploaded.",
    summary: "Remove a known password for good",
    intro:
      "Stop typing a password every time you open a file, or make a restricted document usable in the merge and edit tools. Enter the password once and download an unlocked copy.",
    howTo: [
      "Choose your protected PDF file.",
      "Enter the password if the file asks for one to open.",
      "Press 'Unlock' and download the unlocked file.",
    ],
    sections: [
      {
        heading: "Good to know",
        paragraphs: [
          "This tool does not crack passwords. For files with an open password you need to know it. Files that only restrict printing or copying, and open without asking for a password, need none.",
          "Only remove protection from documents you own or have the right to use.",
        ],
      },
    ],
    faq: [
      {
        q: "I forgot the password. Can you open the file?",
        a: "No. A strongly encrypted PDF cannot be opened without its password; this tool only removes a password you know.",
      },
      {
        q: "Does unlocking change the content?",
        a: "No. Pages, text and images are kept as they are; only the encryption and restrictions are removed.",
      },
    ],
    keywords: ["remove password", "unlock", "decrypt", "remove restrictions"],
  },
};
