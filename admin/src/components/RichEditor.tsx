'use dom';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

/**
 * Rich text editor for post descriptions (runs as a DOM component: real DOM on web,
 * a web view on Android/iOS). Supports headings, bold/italic/underline, text colour,
 * lists, links, alignment and images placed anywhere in the text.
 */
export default function RichEditor({
  initialHtml,
  onChange,
  pickImage,
}: {
  initialHtml: string;
  onChange: (html: string) => Promise<void>;
  pickImage: () => Promise<string | null>;
  dom?: import('expo/dom').DOMProps;
}) {
  const editorRef = useRef<HTMLDivElement>(null);
  const savedRange = useRef<Range | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [showColors, setShowColors] = useState(false);

  // Load the initial content once.
  useEffect(() => {
    if (editorRef.current) editorRef.current.innerHTML = initialHtml || '<p><br></p>';
    ensureTrailingParagraph();
    document.execCommand('styleWithCSS', false, 'true');
    document.execCommand('defaultParagraphSeparator', false, 'p');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emit = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      onChange(editorRef.current?.innerHTML ?? '');
    }, 250);
  };

  const saveSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount && editorRef.current?.contains(sel.anchorNode)) {
      savedRange.current = sel.getRangeAt(0).cloneRange();
    }
  };

  const restoreSelection = () => {
    editorRef.current?.focus();
    const sel = window.getSelection();
    if (sel && savedRange.current) {
      sel.removeAllRanges();
      sel.addRange(savedRange.current);
    }
  };

  const exec = (cmd: string, value?: string) => {
    restoreSelection();
    document.execCommand(cmd, false, value);
    saveSelection();
    emit();
  };

  /** Put the caret at the start of `el` (or at the very end of the editor). */
  const placeCaret = (el: Node, atEnd = false) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    range.collapse(!atEnd);
    const sel = window.getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
    savedRange.current = range.cloneRange();
  };

  /** Make sure the editor never ends with an image, so there is always a line to type on below it. */
  const ensureTrailingParagraph = () => {
    const ed = editorRef.current;
    if (!ed) return null;
    const last = ed.lastElementChild;
    if (!last || last.querySelector('img') || last.tagName === 'IMG') {
      const p = document.createElement('p');
      p.innerHTML = '<br>';
      ed.appendChild(p);
      return p;
    }
    return null;
  };

  /** The editor's direct child (block) that contains `node`. */
  const topBlock = (node: Node | null) => {
    const ed = editorRef.current;
    while (node && node.parentNode && node.parentNode !== ed) node = node.parentNode;
    return node && node.parentNode === ed ? (node as HTMLElement) : null;
  };

  const insertImage = async () => {
    saveSelection();
    setBusy(true);
    setMessage('Uploading image…');
    try {
      const url = await pickImage();
      if (url) {
        const ed = editorRef.current!;
        ed.focus();
        // The image gets its own block, followed by an empty paragraph where typing continues.
        const imgBlock = document.createElement('p');
        imgBlock.className = 'img-block';
        const img = document.createElement('img');
        img.src = url;
        img.alt = '';
        imgBlock.appendChild(img);
        const after = document.createElement('p');
        after.innerHTML = '<br>';

        const block = topBlock(savedRange.current?.startContainer ?? null);
        const blockIsEmpty = block && !block.textContent?.trim() && !block.querySelector('img');
        if (block && blockIsEmpty) {
          ed.replaceChild(imgBlock, block);
        } else if (block) {
          block.after(imgBlock);
        } else {
          ed.appendChild(imgBlock);
        }
        imgBlock.after(after);
        placeCaret(after);
        emit();
      }
      setMessage('');
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Image upload failed.');
    } finally {
      setBusy(false);
    }
  };

  /** Toolbar "New line": add an empty paragraph at the very end, scroll to it and put the caret there. */
  const addLineAtEnd = () => {
    const ed = editorRef.current;
    if (!ed) return;
    const p = document.createElement('p');
    p.innerHTML = '<br>';
    ed.appendChild(p);
    ed.focus();
    placeCaret(p);
    p.scrollIntoView({ block: 'nearest' });
    emit();
  };

  const addLink = () => {
    saveSelection();
    const url = window.prompt('Link address (https://…)');
    if (url && /^https?:\/\//i.test(url)) exec('createLink', url);
  };

  const COLORS = ['#1C2421', '#2E7D32', '#1B5E20', '#1565C0', '#C62828', '#D84315', '#6A1B9A', '#F9A825'];

  const Btn = ({ title, onPress, children }: { title: string; onPress: () => void; children: ReactNode }) => (
    <button
      type="button"
      title={title}
      // mousedown + preventDefault keeps the text selection while clicking the toolbar
      onMouseDown={(e) => {
        e.preventDefault();
        onPress();
      }}
      style={styles.btn}
    >
      {children}
    </button>
  );

  return (
    <div style={styles.wrap}>
      <div style={styles.toolbar}>
        <Btn title="Normal text" onPress={() => exec('formatBlock', '<p>')}>¶</Btn>
        <Btn title="Big heading" onPress={() => exec('formatBlock', '<h2>')}>H2</Btn>
        <Btn title="Small heading" onPress={() => exec('formatBlock', '<h3>')}>H3</Btn>
        <span style={styles.sep} />
        <Btn title="Bold" onPress={() => exec('bold')}><b>B</b></Btn>
        <Btn title="Italic" onPress={() => exec('italic')}><i>I</i></Btn>
        <Btn title="Underline" onPress={() => exec('underline')}><u>U</u></Btn>
        <span style={{ position: 'relative' }}>
          <Btn title="Text colour" onPress={() => { saveSelection(); setShowColors((v) => !v); }}>
            <span style={{ borderBottom: '3px solid #2E7D32', fontWeight: 700 }}>A</span> ▾
          </Btn>
          {showColors ? (
            <div style={styles.palette}>
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  title={c}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    exec('foreColor', c);
                    setShowColors(false);
                  }}
                  style={{ ...styles.swatch, background: c }}
                />
              ))}
            </div>
          ) : null}
        </span>
        <span style={styles.sep} />
        <Btn title="Bullet list" onPress={() => exec('insertUnorderedList')}>• List</Btn>
        <Btn title="Numbered list" onPress={() => exec('insertOrderedList')}>1. List</Btn>
        <Btn title="Quote" onPress={() => exec('formatBlock', '<blockquote>')}>❝</Btn>
        <span style={styles.sep} />
        <Btn title="Align left" onPress={() => exec('justifyLeft')}>⯇</Btn>
        <Btn title="Align centre" onPress={() => exec('justifyCenter')}>≡</Btn>
        <span style={styles.sep} />
        <Btn title="Add link" onPress={addLink}>🔗</Btn>
        <Btn title="Insert image" onPress={insertImage}>🖼 Image</Btn>
        <Btn title="Clear formatting" onPress={() => exec('removeFormat')}>⨯ Format</Btn>
        <Btn title="Add a new line at the end and type there" onPress={addLineAtEnd}>↵ New line</Btn>
      </div>

      {message ? <div style={{ ...styles.msg, color: busy ? '#66736D' : '#C62828' }}>{message}</div> : null}

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={() => {
          ensureTrailingParagraph();
          emit();
        }}
        onKeyUp={saveSelection}
        onMouseUp={saveSelection}
        onBlur={saveSelection}
        // Clicking the empty space below the content puts the caret on a new line at the end.
        onMouseDown={(e) => {
          if (e.target !== editorRef.current) return;
          const ed = editorRef.current!;
          const last = ed.lastElementChild as HTMLElement | null;
          if (last && e.clientY > last.getBoundingClientRect().bottom) {
            e.preventDefault();
            const p = ensureTrailingParagraph() ?? last;
            ed.focus();
            placeCaret(p, true);
          }
        }}
        style={styles.editor}
        className="waf-editor"
      />
      <style>{`
        html, body { margin: 0; }
        .waf-editor:focus { outline: none; }
        .waf-editor h2 { font-size: 22px; color: #1B5E20; margin: 18px 0 8px; }
        .waf-editor h3 { font-size: 18px; margin: 14px 0 6px; }
        .waf-editor p { margin: 0 0 10px; }
        .waf-editor img { max-width: 100%; max-height: 420px; width: auto; height: auto; border-radius: 8px; display: block; margin: 8px auto; }
        .waf-editor .img-block { text-align: center; }
        .waf-editor { padding-bottom: 60px !important; cursor: text; }
        .waf-editor blockquote { margin: 12px 0; padding: 10px 12px; background: #E8F5E9; border-left: 4px solid #2E7D32; border-radius: 6px; }
        .waf-editor a { color: #2E7D32; font-weight: 600; }
        .waf-editor ul, .waf-editor ol { padding-left: 22px; }
      `}</style>
    </div>
  );
}

const styles: Record<string, CSSProperties> = {
  wrap: {
    fontFamily: '-apple-system, Roboto, "Segoe UI", sans-serif',
    border: '1px solid #E1E6E3',
    borderRadius: 10,
    background: '#fff',
    overflow: 'hidden',
    // Fixed-height box: toolbar on top, text area fills the rest and scrolls inside,
    // so the line under the last image is always reachable.
    height: 556,
    display: 'flex',
    flexDirection: 'column',
    boxSizing: 'border-box',
  },
  toolbar: {
    flexShrink: 0,
    display: 'flex',
    flexWrap: 'wrap',
    gap: 4,
    padding: 8,
    borderBottom: '1px solid #E1E6E3',
    background: '#F5F7F6',
    position: 'sticky',
    top: 0,
    zIndex: 2,
  },
  btn: {
    border: '1px solid #E1E6E3',
    background: '#fff',
    borderRadius: 6,
    padding: '6px 9px',
    fontSize: 14,
    cursor: 'pointer',
    color: '#1C2421',
    minWidth: 34,
  },
  sep: { width: 1, background: '#E1E6E3', margin: '2px 4px' },
  palette: {
    position: 'absolute',
    top: 36,
    left: 0,
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 26px)',
    gap: 6,
    padding: 8,
    background: '#fff',
    border: '1px solid #E1E6E3',
    borderRadius: 8,
    boxShadow: '0 4px 14px rgba(0,0,0,0.12)',
    zIndex: 5,
  },
  swatch: { width: 26, height: 26, borderRadius: 13, border: '2px solid #fff', boxShadow: '0 0 0 1px #E1E6E3', cursor: 'pointer' },
  msg: { padding: '6px 12px', fontSize: 13, background: '#FFFDE7' },
  editor: {
    flex: 1,
    minHeight: 0,
    overflowY: 'auto',
    padding: 16,
    fontSize: 16,
    lineHeight: 1.6,
    color: '#1C2421',
  },
};
