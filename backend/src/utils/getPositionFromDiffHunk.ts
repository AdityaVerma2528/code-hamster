// export const getPositionFromDiffHunk = (
//     diffHunk: string,
//     lineNumber: number
// ): number | null => {
//     const diffLines = diffHunk.split("\n");
//     let position = 0;
//     let currentLineNumber = 0;

//     for (const line of diffLines) {
//         if (
//             line.startsWith("+") ||
//             (!line.startsWith("-") && !line.startsWith("@"))
//         ) {
//             position++;
//             currentLineNumber++;
//         } else if (line.startsWith("-")) {
//             continue;
//         }

//         // If we reach the target line number in the diff
//         if (currentLineNumber === lineNumber) {
//             return position;
//         }
//     }

//     return null;
// };
