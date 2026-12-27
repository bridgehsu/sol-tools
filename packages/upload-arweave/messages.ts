import { defineMessages } from "@/i18n";

export const messages = defineMessages({
  en: {
    intro: "Choose an image or JSON file and upload it to Arweave via Irys to get a permanent URI.",
    failed: "Operation failed",
    pickFile: "Click to choose a file",
    cost: "Estimated cost: ~{sol} SOL",
    uploading: "Uploading…",
    upload: "Upload",
    uploaded: "Uploaded: ",
    noUri: "Upload failed: no URI returned",
  },
  zh: {
    intro: "选择图片或 JSON 文件，通过 Irys 上传到 Arweave，得到可引用的永久 URI。",
    failed: "操作失败",
    pickFile: "点击选择文件",
    cost: "预估费用约 {sol} SOL",
    uploading: "上传中…",
    upload: "上传",
    uploaded: "上传成功：",
    noUri: "上传失败，未返回 URI",
  },
});
