// import { ToolNameEnum, type IToolMetadata } from "../../contracts";

// export const lspFindReferencesMetadata: IToolMetadata = {
//   type: "function",
//   function: {
//     name: ToolNameEnum.LSPFindReferences,
//     description: "The references request is sent from the client to the server to resolve project-wide references for the symbol denoted by the given text document position.",
//     parameters: {
//       type: "object",
//       properties: {
//         path: {
//           type: "string",
//           description: "Absolute path, or a path relative to the agent's current working directory."
//         },
//         line: {
//           type: "integer",
//           minimum: 1,
//           description: "1-based line number of the symbol."
//         },
//         character: {
//           type: "integer",
//           minimum: 1,
//           description: "1-based character offset in UTF-16 code units (same as character count for ASCII)."
//         }
//       },
//       required: ["path", "line", "character"]
//     }
//   }
// }