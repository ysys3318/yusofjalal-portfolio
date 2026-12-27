// The CV's design. build.py passes the words in as data, so nothing here needs changing when the content does.
#let cv = json(bytes(sys.inputs.data))
#let ink = rgb("#15191d")
#let soft = rgb("#4a535b")
#let accent = rgb("#0b4a5a") // the deep water of the paintings; prints as a dark grey
#let line-grey = rgb("#b9c2c8")
#let size = 10pt

#set document(title: cv.name + " – Curriculum Vitae", author: cv.name, description: "Curriculum vitae of " + cv.name, date: datetime(..cv.date))
#set page(
  paper: "a4", margin: (x: 18mm, top: 15mm, bottom: 13mm),
  // Only a longer CV needs numbers.
  footer: context if counter(page).final().first() > 1 {
    set text(8pt, fill: soft)
    [#cv.name #h(1fr) #counter(page).display() / #counter(page).final().first()]
  },
)
// No ligatures or hyphens: some résumé scanners lose the letters inside them.
#set text(font: "Mona Sans", size: size, fill: ink, lang: "en", ligatures: false, hyphenate: false)
#let lead = 0.62em
#set par(leading: lead, spacing: lead, justify: false, linebreaks: "optimized")
#set list(marker: text(fill: soft, "•"), indent: 0pt, body-indent: 0.62em, spacing: lead)

// Boxed contacts and dates cannot wrap, even at spaces.
#let guard-box(value) = context {
  if measure(value).width > page.width - 36mm { panic("too wide for the page: " + value) }
}

// A word wider than the line would run off the page without a sound. Stop instead.
#let guard(words) = context {
  let room = page.width - 36mm - 12pt
  for w in words.split(" ") { if measure(w).width > room { panic("too wide for the page: " + w) } }
}

#show heading.where(level: 1): it => block(above: 0pt, below: 11pt, text(26pt, weight: 700, tracking: -0.02em, it.body))
#show heading.where(level: 2): it => block(above: 15pt, below: 7.6pt, sticky: true, width: 100%, {
  text(size, weight: 700, fill: accent, it.body)
  box(width: 1fr, inset: (left: 7pt, bottom: 0.27em), line(length: 100%, stroke: 0.5pt + line-grey))
})

#let to(url, body) = if url == none { body } else { link(url, underline(stroke: 0.5pt + line-grey, offset: 2.2pt, body)) }
#let head(item) = {
  to(item.url, strong(item.title))
  if item.detail != "" [, #text(fill: soft, item.detail)]
  // The space keeps the date a separate word when the text is copied.
  if item.date != "" {
    set text(9.5pt, fill: soft)
    guard-box(item.date)
    [ #h(1fr) #box(item.date)]
  }
}
#set strong(delta: 200)

#heading(level: 1, cv.name)
#block(below: 10pt, {
  set text(8.9pt)
  for (k, c) in cv.contacts.enumerate() {
    if k > 0 { h(0.55em, weak: true); text(fill: line-grey, "|"); h(0.55em, weak: true) }
    guard-box(c.text)
    box(if c.url == none { c.text } else { link(c.url, c.text) })
  }
})

#guard(cv.line)
#block(above: 0pt, below: 0pt, cv.line)

#for part in cv.sections {
  heading(level: 2, part.title)
  for (k, item) in part.items.enumerate() {
    guard(item.title + " " + item.detail + " " + item.date + " " + item.points.join(" ", default: ""))
    if part.style == "skills" {
      block(above: if k == 0 { 0pt } else { lead }, breakable: false, [#strong(item.title + ":") #item.detail])
    } else if part.style == "lines" {
      block(above: if k == 0 { 0pt } else { lead }, breakable: false, head(item))
    } else {
      block(above: if k == 0 { 0pt } else { 0.98em }, breakable: false, {
        head(item)
        if item.points.len() > 0 { block(above: lead, list(..item.points)) }
      })
    }
  }
}
#context [#metadata((page: here().page(), y: here().position().y.pt())) <end>]
