const importRegex = /import\s+(?:[\w\s{},*]+)\s+from\s+['"]([^'"]+)['"]/g;
const extensions = [".ts", ".tsx", ".js", ".jsx", "/index.ts"];

export const extractImportPaths = (fileContent: string): string[] => {
    const paths: string[] = [];
    let match;

    while ((match = importRegex.exec(fileContent)) !== null) {
        paths.push(match[1]);
    }

    return paths;
};

export const resolveImportPath = (
    currentFilePath: string,
    importPath: string
): string => {
    const currentDir = currentFilePath.split("/").slice(0, -1);
    const parts = importPath.split("/");

    for (const part of parts) {
        if (part === "..") currentDir.pop();
        else if (part !== ".") currentDir.push(part);
    }

    return currentDir.join("/");
};

export const generateCandidatePaths = (basePath: string): string[] => {
    return extensions.map((ext) => `${basePath}${ext}`);
};
