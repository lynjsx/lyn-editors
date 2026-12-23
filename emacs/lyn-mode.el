;;; lyn-mode.el --- Lyn's JSX in 23 backend languages  -*- lexical-binding: t; -*-

;; Author: Lyn <https://lynjsx.com>
;; Version: 0.1.0
;; Package-Requires: ((emacs "29.1"))
;; Keywords: languages
;; URL: https://github.com/lynjsx/lyn-editors
;; SPDX-License-Identifier: MIT

;;; Commentary:
;; A major mode for each language, such as `lynpy-mode' for .lynpy files, with colors for the language and the markup in it,
;; comments, and the language's own server through Eglot (M-x eglot).

;;; Code:
(require 'lyn-languages)
(require 'seq)
(require 'subr-x)

(defgroup lyn nil "Lyn's JSX in 23 backend languages." :group 'languages :prefix "lyn-")

(defcustom lyn-indent-offset 4 "Columns for each level." :type 'integer :safe #'integerp)
(defcustom lyn-commands nil
  "Commands that start the servers, such as ((lynpy \"/path/to/lynpy\" \"lsp\"))."
  :type '(alist :key-type symbol :value-type (repeat string)))
(defcustom lyn-project-tools nil
  "Also run the command in the project, such as vendor/bin/lyn or bin/lynpy.
Off, because a program from the folder of the file would then run.  Turn it on
when you trust the projects you open.  Lyn PHP needs it, or a line in `lyn-commands'."
  :type 'boolean)

(defface lyn-component-face '((t :inherit font-lock-type-face)) "The name of a component in a tag.")
(defface lyn-tag-face '((t :inherit font-lock-function-name-face)) "The name of an HTML tag.")
(defface lyn-attribute-face '((t :inherit font-lock-variable-name-face)) "The name of an attribute.")

(defvar-local lyn--language nil "The line of `lyn-languages' for this buffer.")
(defun lyn--get (key) (plist-get (cdr lyn--language) key))

;;; Reading the text
;; One pass from the top of the buffer says what is markup, text, string and comment. Only that way is the apostrophe in
;; <p>Don't</p> no string, and the < in a < b no tag.

(defconst lyn--void "\\`\\(?:area\\|base\\|br\\|col\\|embed\\|hr\\|img\\|input\\|link\\|meta\\|param\\|source\\|track\\|wbr\\)\\'")
(defconst lyn--tag "<\\([A-Za-z][A-Za-z0-9_.:-]*\\)\\(?:[ \t\n/>]\\|\\'\\)")
(defconst lyn--not-tag "\\`\\(?:[A-Z]\\|class\\|typename\\|int\\|num\\|bool\\|double\\|dynamic\\|void\\|String\\|Object\\)\\'")

(defun lyn--fence (from to class)
  "Make FROM..TO one string or comment, by CLASS."
  (when (> (- to from) 1)
    (put-text-property from (1+ from) 'syntax-table class)
    (put-text-property (1- to) to 'syntax-table class)
    (put-text-property from to 'syntax-multiline t)))

(defun lyn--face (from to face) (put-text-property from to 'lyn-face face))

(defun lyn--skip-string (open raw id)
  "Go behind the string that starts with OPEN before point."
  (let ((depth 0) done)
    (while (and (not done) (not (eobp)))
      (cond ((and (not raw) (= depth 0) (eq (char-after) ?\\) (not (and (eq id 'lyns) (eq (char-after (1+ (point))) ?\())))
             (goto-char (min (point-max) (+ 2 (point)))))
            ;; Quotes inside an interpolation don't end the string
            ((and (not raw) (looking-at (pcase id ((or 'lynr 'lynx) "#{") ('lynd "\\${") ('lyns "\\\\(") (_ "\\`a\\`"))))
             (goto-char (match-end 0)) (setq depth (1+ depth)))
            ((and (> depth 0) (looking-at "[{(]")) (forward-char) (setq depth (1+ depth)))
            ((and (> depth 0) (looking-at "[})]")) (forward-char) (setq depth (1- depth)))
            ((and (> depth 0) (looking-at "\"\\(?:[^\"\\\n]\\|\\\\.\\)*\"\\|'\\(?:[^'\\\n]\\|\\\\.\\)*'")) (goto-char (match-end 0)))
            ((and (= depth 0) (looking-at-p (regexp-quote open))) (forward-char (length open)) (setq done t))
            (t (forward-char))))))

(defun lyn--scan (end)
  "Read the buffer from its start to END, and mark strings, comments and markup."
  (let* ((id (car lyn--language)) (case-fold-search nil)
         (line (lyn--get :line)) (block (lyn--get :block)) (raw (lyn--get :raw))
         (strings (append (pcase id ('lynl '(("[[" . "]]"))) ('lynrs '(("r#\"" . "\"#"))) ('lyncpp '(("R\"(" . ")\""))) ('lyno '(("{|" . "|}"))))
                          (mapcar (lambda (q) (cons q q)) (lyn--get :strings))))
         (heredoc (pcase id ('lyn "<<<[ \t]*[\"']?\\([A-Za-z_][A-Za-z0-9_]*\\)[\"']?$") ((or 'lynr 'lynp) "<<[~-]?[\"']?\\([A-Z_][A-Za-z0-9_]*\\)[\"']?")))
         (interesting (concat "[][{}()<'\"`]" (and block (concat "\\|" (regexp-quote (car block))))
                              (mapconcat (lambda (c) (concat "\\|" (regexp-quote c))) line "")
                              (pcase id ('lynrs "\\|r#\"") ('lyncpp "\\|R\"(") ('lyno "\\|{|") (_ ""))))
         (stack nil) start)                       ; what is open: `code', `tag', `void' or `children'
    (goto-char (point-min))
    (while (< (point) end)
      (pcase (car stack)
        ((or 'tag 'void)
         (skip-chars-forward " \t\n")
         (setq start (point))
         (cond ((eobp))
               ((looking-at "/>") (goto-char (match-end 0)) (lyn--face start (point) 'lyn-tag-face) (pop stack))
               ((eq (char-after) ?>) (forward-char) (lyn--face start (point) 'lyn-tag-face)
                (if (eq (pop stack) 'tag) (push 'children stack)))
               ((eq (char-after) ?{) (forward-char) (push 'code stack))
               ((memq (char-after) '(?\" ?'))
                (let ((quote (char-to-string (char-after))))
                  (forward-char) (search-forward quote nil 'move) (lyn--fence start (point) '(15))))
               ((looking-at "[A-Za-z_@:][A-Za-z0-9_:.@-]*") (goto-char (match-end 0)) (lyn--face start (point) 'lyn-attribute-face))
               (t (forward-char))))
        ('children
         (setq start (point))
         (skip-chars-forward "^<{")
         ;; Text: its quotes and its signs for comments mean nothing
         (put-text-property start (point) 'lyn-text t)
         (let ((to (point)))
           (save-excursion (goto-char start)
                           (while (progn (skip-chars-forward "^\"'`#/%*()[]-" to) (< (point) to))
                             (put-text-property (point) (1+ (point)) 'syntax-table '(1)) (forward-char))))
         (setq start (point))
         (cond ((eobp))
               ((eq (char-after) ?{) (forward-char) (push 'code stack))
               ((looking-at "<!--") (search-forward "-->" nil 'move) (lyn--fence start (point) '(14)))
               ((looking-at "</\\([A-Za-z][A-Za-z0-9_.:-]*\\)?[ \t\n]*>") (goto-char (match-end 0)) (pop stack)
                (lyn--face start (point) (if (and (match-string 1) (string-match-p "\\`[A-Z]\\|[.:]" (match-string 1))) 'lyn-component-face 'lyn-tag-face)))
               ((looking-at "<>") (goto-char (match-end 0)) (push 'children stack) (lyn--face start (point) 'lyn-tag-face))
               ((lyn--open-tag) (push (if (string-match-p lyn--void (match-string 1)) 'void 'tag) stack))
               (t (forward-char))))
        (_
         (if (not (re-search-forward interesting nil t)) (goto-char (point-max))
           (goto-char (setq start (match-beginning 0)))
           (cond
            ((and block (looking-at-p (regexp-quote (car block))))
             (search-forward (cadr block) nil 'move) (lyn--fence start (point) '(14)))
            ((lyn--at-line-comment line id) (end-of-line) (lyn--fence start (point) '(14)))
            ((and heredoc (looking-at heredoc))
             (let ((name (match-string 1))) (end-of-line)
                  (re-search-forward (concat "^[ \t]*" (regexp-quote name) "\\_>") nil 'move) (lyn--fence start (point) '(15))))
            ((and (lyn--get :char) (looking-at "'\\(?:[^'\\\n]\\|\\\\[^\n][^'\n]\\{0,9\\}\\)'"))
             (goto-char (match-end 0)) (lyn--fence start (point) '(15)))
            ((let ((found (seq-find (lambda (s) (looking-at-p (regexp-quote (car s)))) strings)))
               (when found
                 (forward-char (length (car found)))
                 (lyn--skip-string (cdr found) (or raw (string= (car found) "`") (not (equal (car found) (cdr found)))) id)
                 (lyn--fence start (point) '(15)) t)))
            ((memq (char-after) '(?{ ?\( ?\[)) (push (if (eq (char-after) ?{) 'code 'group) stack) (forward-char))
            ((memq (char-after) '(?} ?\) ?\])) (if stack (pop stack)) (forward-char))
            ((and (eq (char-after) ?<) (not (memq (char-before) '(?\) ?\] ?: ?< ?_))) (not (and (char-before) (string-match-p "[A-Za-z0-9]" (char-to-string (char-before)))))
                  (cond ((looking-at (if (memq id '(lynx lyno lyngl)) "<>[ \t\n]*\\(?:<[^<]\\|{\\)" "<>")) (forward-char 2) (push 'children stack) (lyn--face start (point) 'lyn-tag-face) t)
                        ((and (looking-at lyn--tag) (not (string-match-p lyn--not-tag (match-string 1)))) (lyn--open-tag)
                         (push (if (string-match-p lyn--void (match-string 1)) 'void 'tag) stack) t))))
            (t (forward-char)))))))))

(defun lyn--open-tag ()
  "Go behind the name of the tag at point, and give it a face."
  (when (looking-at lyn--tag)
    (let ((name (match-string 1)))
      (lyn--face (match-beginning 0) (match-end 1) (if (let (case-fold-search) (string-match-p "\\`[A-Z]\\|[.:]" name)) 'lyn-component-face 'lyn-tag-face))
      (goto-char (match-end 1)) t)))

(defun lyn--at-line-comment (line id)
  (and (seq-some (lambda (c) (looking-at-p (regexp-quote c))) line)
       (pcase id
         ('lyn (not (looking-at-p "#\\[")))
         ('lynt (save-excursion (skip-chars-backward " \t") (or (bolp) (eq (char-before) ?\;))))
         ((or 'lynp 'lynt) (not (eq (char-before) ?$)))
         (_ t))))

(defun lyn--propertize (_start end)
  (with-silent-modifications
    (remove-text-properties (point-min) (point-max) '(syntax-table nil lyn-face nil lyn-text nil syntax-multiline nil))
    (save-match-data (lyn--scan end))))

;;; Colors
(defun lyn--words (key) (concat "\\_<" (regexp-opt (lyn--get key) t) "\\_>"))

(defun lyn--match (regexp)
  "A matcher for REGEXP outside of text and markup."
  (lambda (limit)
    (let (found)
      (while (and (not found) (re-search-forward regexp limit t))
        (let ((at (match-beginning 0)))
          (unless (or (get-text-property at 'lyn-text) (get-text-property at 'lyn-face) (nth 8 (save-excursion (save-match-data (syntax-ppss at))))) (setq found t))))
      found)))

(defun lyn--match-marked (limit)
  "The next text that `lyn--scan' gave a face."
  (let ((from (if (get-text-property (point) 'lyn-face) (point) (next-single-property-change (point) 'lyn-face nil limit))))
    (when (and from (< from limit))
      (let ((to (next-single-property-change from 'lyn-face nil limit)))
        (set-match-data (list from to)) (goto-char to) t))))

(defun lyn--keywords ()
  (append
   '((lyn--match-marked 0 (get-text-property (match-beginning 0) 'lyn-face) t))
   (when (lyn--get :define)
     `((,(lyn--match (concat "\\_<" (regexp-opt (mapcar (lambda (w) (string-remove-suffix "." w)) (lyn--get :define)) t) "\\_>\\(?:\\.?[ \t]+\\([A-Za-z_][A-Za-z0-9_-]*[?!]?\\)\\)?"))
        (1 font-lock-keyword-face) (2 font-lock-function-name-face nil t))))
   (seq-mapcat (lambda (pair) (when (lyn--get (car pair)) `((,(lyn--match (lyn--words (car pair))) 0 ,(cdr pair)))))
               '((:keyword . font-lock-keyword-face) (:type . font-lock-type-face) (:constant . font-lock-constant-face) (:builtin . font-lock-builtin-face)))
   (unless (string= (lyn--get :var) "")
     `((,(lyn--match (concat "[" (lyn--get :var) "]+[A-Za-z_][A-Za-z0-9_]*")) 0 font-lock-variable-name-face)))
   `((,(lyn--match "@+[A-Za-z_][A-Za-z0-9_.]*") 0 font-lock-preprocessor-face)
     ("\\(?:@\\|lyn:\\)[A-Za-z]+" 0 (when (nth 4 (save-excursion (syntax-ppss (match-beginning 0)))) 'font-lock-preprocessor-face) prepend))))

;;; Indentation: by brackets, open tags, and the line before
(defun lyn--indent-step (from to)
  "How much deeper the line after the one between FROM and TO goes."
  (save-excursion
    (goto-char to) (skip-chars-backward " \t" from)
    (let* ((last (char-before))
           (tag (save-excursion (goto-char from) (re-search-forward "</?[A-Za-z]\\|<>" to t)))
           (markup (and (eq last ?>) (eq (get-text-property (1- (point)) 'lyn-face) 'lyn-tag-face)))
           (self (and markup (eq (char-before (1- (point))) ?/)))
           (lone (save-excursion (goto-char from) (looking-at-p "/?>"))))
      (cond ((memq last '(?{ ?\( ?\[)) lyn-indent-offset)
            ;; The end of a tag that began on an earlier line
            ((and markup (not tag)) (cond (self (if lone 0 (- lyn-indent-offset))) (lone lyn-indent-offset) (t 0)))
            (self 0)
            (markup (if (save-excursion (goto-char from) (re-search-forward "</" to t)) 0 lyn-indent-offset))
            ;; A tag that goes on on the next line
            ((save-excursion (goto-char from)
                             (and (re-search-forward "<[A-Za-z]\\(?:[^<>\n]\\|[=-]>\\)*$" to t)
                                  (eq (get-text-property (match-beginning 0) 'lyn-face) (if (let (case-fold-search) (string-match-p "\\`<[A-Z]" (match-string 0))) 'lyn-component-face 'lyn-tag-face))))
             lyn-indent-offset)
            (t 0)))))

(defun lyn-indent-line ()
  "Indent like the line before, one level deeper behind an open bracket or tag."
  (interactive)
  (let* ((offset (- (point) (save-excursion (back-to-indentation) (point))))
         (closes (save-excursion (back-to-indentation) (looking-at-p "[])}]\\|</\\|/?>")))
         (column (save-excursion
                   (beginning-of-line)
                   (if (not (re-search-backward "[^ \t\n]" nil t)) 0
                     (end-of-line)
                     (let ((to (point)))
                       (back-to-indentation)
                       (+ (current-column) (lyn--indent-step (point) to)))))))
    (indent-line-to (max 0 (if closes (- column lyn-indent-offset) column)))
    (when (> offset 0) (forward-char offset))))

;;; The modes
(defvar lyn-base-syntax-table
  (let ((table (make-syntax-table)))
    (modify-syntax-entry ?\" "." table) (modify-syntax-entry ?' "." table) (modify-syntax-entry ?` "." table)
    (modify-syntax-entry ?_ "_" table) (modify-syntax-entry ?$ "." table) (modify-syntax-entry ?\\ "." table) table)
  "Strings and comments come from `lyn--scan', so the quotes have no meaning here.")

(define-derived-mode lyn-base-mode prog-mode "Lyn"
  "What all Lyn modes share."
  :syntax-table lyn-base-syntax-table
  (setq-local syntax-propertize-function #'lyn--propertize
              parse-sexp-lookup-properties t
              indent-line-function #'lyn-indent-line
              indent-tabs-mode nil))

(defun lyn--setup (id)
  (setq lyn--language (assq id lyn-languages))
  (let ((line (car (lyn--get :line))) (block (lyn--get :block)))
    (setq-local comment-start (concat (or line (car block)) " ")
                comment-end (if line "" (concat " " (cadr block)))
                comment-start-skip (concat (regexp-quote (or line (car block))) "+[ \t]*")
                font-lock-defaults `(,(lyn--keywords) nil ,(eq id 'lyncb))))
  (when (eq id 'lyncb) (let ((table (copy-syntax-table (syntax-table)))) (modify-syntax-entry ?- "_" table) (set-syntax-table table))))

(defvar lyn-modes nil "The major modes, with their languages.")
(dolist (l lyn-languages)
  (let* ((id (car l)) (mode (intern (if (eq id 'lyn) "lynphp-mode" (format "%s-mode" id)))))
    (eval `(define-derived-mode ,mode lyn-base-mode ,(plist-get (cdr l) :name)
             ,(format "Major mode for %s files." (plist-get (cdr l) :name)) (lyn--setup ',id)) t)
    (push (cons mode id) lyn-modes)
    (dolist (ext (plist-get (cdr l) :ext))
      (add-to-list 'auto-mode-alist (cons (format "\\.%s\\'" ext) mode)))))

;;; Servers
(defun lyn-root (&optional file)
  "The folder of the nearest lyn.json, or that of FILE."
  (let ((file (or file buffer-file-name default-directory)))
    (expand-file-name (or (locate-dominating-file file "lyn.json") (file-name-directory file)))))

(defun lyn-command (id root)
  "The command that starts the server of ID for the app in ROOT."
  (let* ((l (cdr (assq id lyn-languages))) (cli (plist-get l :cli))
         (own (and lyn-project-tools (seq-find #'file-regular-p (mapcar (lambda (p) (expand-file-name p root)) (plist-get l :project))))))
    (cond ((alist-get id lyn-commands))
          (own (if (eq id 'lyn) (list "php" own "lsp") (list own "lsp")))
          ;; PHP's command has the same name as Go's, so the one on the PATH may be the wrong one
          ((and (not (eq id 'lyn)) (executable-find cli)) (list cli "lsp"))
          (t (user-error "%s wasn't found: put `%s' on the PATH, or see `lyn-project-tools' and `lyn-commands'" (plist-get l :name) cli)))))

(defun lyn--project (dir)
  (when (derived-mode-p 'lyn-base-mode)
    (when-let* ((root (locate-dominating-file dir "lyn.json"))) (cons 'transient (expand-file-name root)))))
(add-hook 'project-find-functions #'lyn--project)

(defvar eglot-server-programs)
(with-eval-after-load 'eglot
  (dolist (m lyn-modes)
    (let ((id (cdr m)))
      (add-to-list 'eglot-server-programs
                   (cons (list (list (car m) :language-id (symbol-name id))) (lambda (&rest _) (lyn-command id (lyn-root))))))))

(provide 'lyn-mode)
;;; lyn-mode.el ends here
