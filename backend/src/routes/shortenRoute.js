import { Router } from "express";
import { generateCode } from "../utils/codeGenerator.js";
import { isValidUrl } from "../utils/urlValidator.js";
const router = Router();

export const urls = new Map();

router.get("/mylist", (req, res) => {
  const list = [...urls.keys()];
  return res
    .status(200)
    .json({ success: true, result: list, message: "Success" });
});

router.get(`/url/`, (req, res) => {});

router.post("/url", (req, res) => {
  const { label, url } = req.body;

  if (!label || label.trim().length < 1) {
    return res
      .status(400)
      .json({ success: false, message: "label was required" });
  }

  if (!url || url.trim().length < 1) {
    return res.status(400).json({ success: false, message: "url is required" });
  }

  if(!isValidUrl(url)){
    return res.status(400).json({success: false, message: 
      "Invalid Url"
    })
  }

  let code = generateCode();

  while (urls.has(code)) {
    code = generateCode();
  }

  urls.set(label, {code, url})

  return res.status(201).json({
    success: true,
    result: {
      label,
      shortCode: code,
      shortUrl: `${process.env.BASE_URL || "http://localhost:3000"}/${code}`,
    },
    message: "create a new url",
  });
});

export default router;
