package com.lynjsx.editor;

import com.intellij.ide.FileIconProvider;
import com.intellij.openapi.project.Project;
import com.intellij.openapi.util.IconLoader;
import com.intellij.openapi.util.Iconable;
import com.intellij.openapi.vfs.VirtualFile;
import org.jetbrains.annotations.NotNull;
import org.jetbrains.annotations.Nullable;

import javax.swing.Icon;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Each language's files have their own icon. */
public final class LynIcons implements FileIconProvider {
    private static final Map<String, Icon> ICONS = new ConcurrentHashMap<>();

    @Override
    public @Nullable Icon getIcon(@NotNull VirtualFile file, @Iconable.IconFlags int flags, @Nullable Project project) {
        String extension = file.getExtension();
        LynLanguage language = extension == null || file.isDirectory() ? null : LynLanguage.ofExtension(extension);
        return language == null ? null : ICONS.computeIfAbsent(language.id(), id -> IconLoader.getIcon("/icons/" + id + ".svg", LynIcons.class));
    }
}
