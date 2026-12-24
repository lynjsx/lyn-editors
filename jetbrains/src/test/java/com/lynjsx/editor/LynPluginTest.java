package com.lynjsx.editor;

import com.intellij.openapi.editor.highlighter.HighlighterIterator;
import com.intellij.openapi.util.SystemInfo;
import com.intellij.testFramework.fixtures.BasePlatformTestCase;
import com.redhat.devtools.lsp4ij.LanguageServersRegistry;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

public class LynPluginTest extends BasePlatformTestCase {
    public void testEveryLanguageIsHighlighted() {
        assertEquals(23, LynLanguage.ALL.size());
        for (LynLanguage l : LynLanguage.ALL) for (String extension : l.extensions()) {
            var file = myFixture.configureByText("page." + extension, "<section class=\"card\"><TicketCard title=\"Opera\" onClick={add} /></section>\n");
            assertEquals(l.name(), "textmate", file.getFileType().getName().toLowerCase());
            var scopes = new StringBuilder();
            HighlighterIterator it = myFixture.getEditor().getHighlighter().createIterator(0);
            for (; !it.atEnd(); it.advance()) scopes.append(it.getTokenType()).append('\n');
            assertTrue(l.name() + "\n" + scopes, scopes.toString().contains("support.class.component." + l.id()));
            assertTrue(l.name() + "\n" + scopes, scopes.toString().contains("attribute-name.event"));
        }
    }

    public void testEveryLanguageHasAnIconAndAServer() {
        for (LynLanguage l : LynLanguage.ALL) for (String extension : l.extensions()) {
            var file = myFixture.configureByText("page." + extension, "").getVirtualFile();
            var icon = new LynIcons().getIcon(file, 0, getProject());
            assertNotNull(l.name(), icon);
            assertEquals(l.name(), 16, icon.getIconWidth());
            assertNotNull(l.name(), LanguageServersRegistry.getInstance().getServerDefinition("lyn." + l.id()));
        }
    }

    public void testCommands() throws Exception {
        Path root = Files.createTempDirectory("lyn");
        LynLanguage python = LynLanguage.of("lynpy"), php = LynLanguage.of("lyn");
        assertEquals(List.of("/x/lynpy", "lsp"), LynCommand.find(python, root, " /x/lynpy ", false));
        assertEquals(List.of("php", "/x/lyn", "lsp"), LynCommand.find(php, root, "/x/lyn", false));
        Path own = Files.createDirectories(root.resolve("vendor/bin")).resolve("lyn");
        Files.createFile(own);
        assertEquals(List.of("php", own.toString(), "lsp"), LynCommand.find(php, root, "", true));
        assertNull("not from a project that isn't trusted", LynCommand.find(php, root, "", false));
        if (!SystemInfo.isWindows) {
            Path bin = Files.createDirectories(root.resolve("bin")).resolve("lynpy");
            Files.createFile(bin);
            assertEquals(List.of(bin.toString(), "lsp"), LynCommand.find(python, root, null, true));
        }
        Files.createFile(root.resolve("lyn.json"));
        Path page = Files.createDirectories(root.resolve("ui/pages"));
        assertEquals(root, LynCommand.root(page, root));
        assertNull(LynCommand.root(page, page));
    }

    public void testSettingsAreKept() {
        var settings = LynSettings.get();
        settings.setPath("lynz", " /opt/lynz ");
        var other = new LynSettings();
        other.loadState(settings.getState());
        assertEquals("/opt/lynz", other.path("lynz"));
        settings.setPath("lynz", "");
        assertEquals("", settings.path("lynz"));
    }

    public void testPathLookup() throws Exception {
        if (com.intellij.openapi.util.SystemInfo.isWindows) return;
        var dir = java.nio.file.Files.createTempDirectory("lyn");
        var file = java.nio.file.Files.createFile(dir.resolve("lynpy"));
        assertNull("not a program", LynCommand.onPath("lynpy", dir.toString()));
        assertTrue(file.toFile().setExecutable(true));
        assertEquals(java.util.List.of(file.toString(), "lsp"), LynCommand.onPath("lynpy", ".:/nowhere:" + dir));
        assertNull(LynCommand.onPath("lynpy", "."));
        assertNull(LynCommand.onPath("lynpy", null));
    }
}
