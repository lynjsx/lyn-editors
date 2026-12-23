package com.lynjsx.editor;

import com.intellij.execution.configurations.GeneralCommandLine;
import com.intellij.ide.trustedProjects.TrustedProjects;
import com.intellij.openapi.fileEditor.FileEditorManager;
import com.intellij.openapi.project.Project;
import com.intellij.openapi.vfs.VirtualFile;
import com.redhat.devtools.lsp4ij.LanguageServerFactory;
import com.redhat.devtools.lsp4ij.server.CannotStartProcessException;
import com.redhat.devtools.lsp4ij.server.OSProcessStreamConnectionProvider;
import com.redhat.devtools.lsp4ij.server.StreamConnectionProvider;
import org.jetbrains.annotations.NotNull;

import java.nio.file.Path;

/** Starts {@code <command> lsp} in the folder of the project's lyn.json. Each language has a subclass in {@link LynServers}. */
public abstract class LynServerFactory implements LanguageServerFactory {
    private final LynLanguage language;

    protected LynServerFactory(String id) {
        language = LynLanguage.of(id);
    }

    @Override
    public @NotNull StreamConnectionProvider createConnectionProvider(@NotNull Project project) {
        Path root = root(project);
        var command = LynCommand.find(language, root, LynSettings.get().path(language.id()), TrustedProjects.isProjectTrusted(project));
        if (command == null) return new Missing(language);
        var line = new GeneralCommandLine(command).withWorkingDirectory(root);
        return new OSProcessStreamConnectionProvider(line) {};
    }

    // A project can hold more than one app: the one of an open file counts
    private Path root(Project project) {
        Path base = Path.of(project.getBasePath() == null ? "." : project.getBasePath());
        for (VirtualFile file : FileEditorManager.getInstance(project).getOpenFiles()) {
            if (file.getExtension() == null || !language.extensions().contains(file.getExtension()) || !file.isInLocalFileSystem()) continue;
            Path root = LynCommand.root(file.toNioPath().getParent(), base);
            if (root != null) return root;
        }
        return base;
    }

    private static final class Missing extends OSProcessStreamConnectionProvider {
        private final LynLanguage language;

        Missing(LynLanguage language) {
            this.language = language;
        }

        @Override
        public void start() throws CannotStartProcessException {
            throw new CannotStartProcessException(language.name() + " wasn't found. Install it in the project, put \"" + language.command()
                + "\" on the PATH, or name it in Settings | Tools | Lyn.");
        }
    }
}
