import { Router } from "express";
import { generateCode } from "../utils/codeGenerator.js";
import { validateUrl } from "../utils/urlValidator.js";
import { validateAlias } from "../utils/aliasValidator.js";
import { checkUser, requiredAuth } from "../middleware/authMiddleware.js";
import Url from "../model/urlModel.js";
import { slidingLimiter, urlLimiter } from "../middleware/apiLimiter.js";

const router = Router();

router.get("/mylist", requiredAuth, async (req, res) => {
  try {
    const currentUrls = await Url.find({ userId: req.user._id });

    return res.status(200).json({
      success: true,
      results: currentUrls,
      message: currentUrls.length === 0 ? "No urls" : "Full list",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/url/:code", async (req, res) => {
  try {
    const { code } = req.params;

    const urlEntry = await Url.findOne({
      $or: [{ code }, { alias: code }],
    });

    if (!urlEntry) {
      return res
        .status(404)
        .json({ success: false, message: "code doesnt exist" });
    }

    urlEntry.visits += 1;
    await urlEntry.save();

    return res.redirect(302, urlEntry.originalUrl);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/stats/:code", async (req, res) => {
  try {
    const { code } = req.params;

    const metadata = await Url.findOne({
      $or: [{ code }, { alias: code }],
    });

    if (!metadata) {
      return res
        .status(404)
        .json({ success: false, message: "Code not found" });
    }

    return res.status(200).json({ success: true, result: metadata });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.post("/url", slidingLimiter, requiredAuth, async (req, res) => {
  try {
    const { alias, url } = req.body ?? {};

    const urlCheck = validateUrl(url);
    if (!urlCheck.valid) {
      return res
        .status(400)
        .json({ success: false, message: urlCheck.message });
    }

    // 1. Validate custom alias if provided
    let cleanAlias = null;
    if (
      alias !== undefined &&
      alias !== null &&
      String(alias).trim().length > 0
    ) {
      if (typeof alias !== "string") {
        return res.status(400).json({
          success: false,
          message:
            "Invalid alias. Must be 3-30 characters and contain only letters and numbers (no special characters).",
        });
      }

      cleanAlias = alias.trim();

      const aliasCheck = validateAlias(cleanAlias);
      if (!aliasCheck.valid) {
        return res.status(400).json({
          success: false,
          message: aliasCheck.message,
        });
      }

      const aliasExists = await Url.exists({
        $or: [{ alias: cleanAlias }, { code: cleanAlias }],
      });

      if (aliasExists) {
        return res
          .status(400)
          .json({ success: false, message: "Alias already exists" });
      }
    }

    // 2. Generate unique code
    let code = generateCode();
    while (await Url.exists({ $or: [{ code }, { alias: code }] })) {
      code = generateCode();
    }

    // 3. Create new entry in MongoDB
    const newUrl = await Url.create({
      userId: req.user?._id ?? null,
      ...(cleanAlias ? { alias: cleanAlias } : {}),
      code,
      originalUrl: url.trim(),
      visits: 0,
    });

    const identifier = cleanAlias || code;

    return res.status(201).json({
      success: true,
      result: {
        newUrl,
        shortUrl: `http://localhost:3000/api/shorten/url/${identifier}`,
      },
      message: "create a new url",
    });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ success: false, message: "Alias or code already exists" });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.delete("/url/:code", requiredAuth, async (req, res) => {
  try {
    const { code } = req.params;


    const deleteUrl = await Url.findOneAndDelete({
      $or: [{ code }, { alias: code }],
      userId: req.user?._id
    });

    if (!deleteUrl) {
      return res.status(404).json({ success: false, message: "url not exist" });
    }

    return res.status(200).json({
      success: true,
      result: deleteUrl,
      message: "Deleted successfully",
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
