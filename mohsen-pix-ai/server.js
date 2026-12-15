import express from "express";
import cors from "cors";
import multer from "multer";
import { HfInference } from "@huggingface/inference";

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 12 * 1024 * 1024 } });
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.static("public"));

const port = process.env.PORT || 10000;
const hf = process.env.HF_TOKEN ? new HfInference(process.env.HF_TOKEN) : null;
const imageModel = process.env.IMAGE_MODEL || "black-forest-labs/FLUX.1-schnell";
const editModel = process.env.EDIT_MODEL || "Qwen/Qwen-Image-Edit";

app.get("/api/health", (_req, res) => res.json({
  ok: true,
  service: "MOHSEN PIX AI",
  generationConfigured: Boolean(hf),
  imageModel,
  editModel
}));

app.post("/api/generate", async (req, res) => {
  try {
    const prompt = String(req.body?.prompt || "").trim();
    if (!prompt) return res.status(400).json({ error: "توضیح تصویر را وارد کن." });
    if (!hf) return res.status(503).json({ error: "موتور تصویر هنوز متصل نشده است. مدیر باید HF_TOKEN را در متغیرهای محیطی سرور تنظیم کند." });
    const result = await hf.textToImage({ model: imageModel, inputs: prompt });
    const buffer = Buffer.from(await result.arrayBuffer());
    res.json({ image: `data:${result.type || "image/png"};base64,${buffer.toString("base64")}`, model: imageModel });
  } catch (error) {
    res.status(502).json({ error: error.message || "تولید تصویر ناموفق بود." });
  }
});

app.post("/api/edit", upload.single("image"), async (req, res) => {
  try {
    const prompt = String(req.body?.prompt || "").trim();
    if (!req.file) return res.status(400).json({ error: "ابتدا یک تصویر آپلود کن." });
    if (!prompt) return res.status(400).json({ error: "دستور ویرایش را بنویس." });
    if (!hf) return res.status(503).json({ error: "موتور ویرایش هنوز متصل نشده است. مدیر باید HF_TOKEN را در متغیرهای محیطی سرور تنظیم کند." });
    const result = await hf.imageToImage({
      model: editModel,
      inputs: new Blob([req.file.buffer], { type: req.file.mimetype }),
      prompt
    });
    const buffer = Buffer.from(await result.arrayBuffer());
    res.json({ image: `data:${result.type || "image/png"};base64,${buffer.toString("base64")}`, model: editModel });
  } catch (error) {
    res.status(502).json({ error: error.message || "ویرایش تصویر ناموفق بود. ممکن است مدل انتخابی از این سرویس‌دهنده پشتیبانی نکند." });
  }
});

app.listen(port, () => console.log(`MOHSEN PIX AI listening on ${port}`));
