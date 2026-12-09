from pypdf import PdfReader
r = PdfReader('Event Platform Hiring Assignment.pdf')
with open('pdf_out.txt', 'w', encoding='utf-8') as f:
    for i in range(len(r.pages)):
        f.write(r.pages[i].extract_text())
        f.write('\n---PAGE---\n')
print("Done, pages:", len(r.pages))
