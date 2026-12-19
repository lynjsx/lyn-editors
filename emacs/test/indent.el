;;; The indentation of markup  -*- lexical-binding: t; -*-
(require 'lyn-mode)
(let* ((want "return (\n    <section\n        class=\"a\"\n        onClick={lambda: go()}\n    >\n        <b>x</b>\n        <Card\n            title=\"a\">\n            {items}\n        </Card>\n        <input\n            name=\"q\"\n        />\n        <input name=\"z\"\n            value=\"1\" />\n        <br />\n        <p>\n            text\n        </p>\n    </section>\n)\n") got)
 (with-temp-buffer (insert (replace-regexp-in-string "^ +" "" want)) (lynpy-mode) (let ((inhibit-message t)) (indent-region (point-min) (point-max))) (setq got (buffer-string)))
 (if (equal got want) (message "ok") (message "%s" got) (kill-emacs 1)))
