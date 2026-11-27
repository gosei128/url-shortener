import { Router } from "express";
import { generateCode } from "../utils/codeGenerator.js";
import { isValidUrl, isValidAlias } from "../utils/urlValidator.js";
import { readUrls, writeUrls } from "../utils/fileStore.js";

const router = Router();

router.get("/mylist", async (req, res) => {
  const currentUrls = await readUrls();

  return res.status(200).json({
    success: true,
    results: currentUrls,
    message: currentUrls.length === 0 ? "No urls" : "Full list",
  });
});

router.get("/url/:code", async (req, res) => {
  const { code } = req.params;

  const currentUrls = await readUrls();

  const urlEntry = currentUrls.find(
    (item) => item.code === code || item.alias === code
  );

  if (!urlEntry) {
    return res.status(404).json({ success: false, message: "code doesnt exist" });
  }

  urlEntry.visits = (urlEntry.visits || 0) + 1;

  await writeUrls(currentUrls);

  return res.redirect(302, urlEntry.originalUrl);
});

router.get("/stats/:code", async (req, res) => {
  const { code } = req.params;

  const currentUrls = await readUrls();

  const metadata = currentUrls.find(
    (item) => item.code === code || item.alias === code
  );

  if (!metadata) {
    return res.status(404).json({ success: false, message: "Code not found" });
  }

  return res.status(200).json({ success: true, result: metadata });
});

router.post("/url", async (req, res) => {
  const { alias, url } = req.body;

  if (!url || typeof url !== "string" || url.trim().length < 1) {
    return res.status(400).json({ success: false, message: "url is required" });
  }

  if (!isValidUrl(url)) {
    return res.status(400).json({ success: false, message: "Invalid Url" });
  }

  const currentUrls = await readUrls();

  // Validate custom alias if provided
  let cleanAlias = null;
  if (alias !== undefined && alias !== null && String(alias).trim().length > 0) {
    cleanAlias = String(alias).trim();

    if (!isValidAlias(cleanAlias)) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid alias. Must be 3-30 characters and only contain letters, numbers, hyphens (-), and underscores (_)",
      });
    }

    const isTaken = currentUrls.some(
      (item) => item.alias === cleanAlias || item.code === cleanAlias
    );

    if (isTaken) {
      return res.status(400).json({ success: false, message: "Alias already exists" });
    }
  }

  // Generate unique code that doesn't collide with any existing code or alias
  let code = generateCode();
  while (currentUrls.some((item) => item.code === code || item.alias === code)) {
    code = generateCode();
  }

  const newUrl = {
    alias: cleanAlias,
    code,
    originalUrl: url,
    visits: 0,
    created_at: new Date().toISOString(),
  };
  currentUrls.push(newUrl);

  await writeUrls(currentUrls);

  const identifier = cleanAlias || code;

  return res.status(201).json({
    success: true,
    result: {
      alias: cleanAlias,
      shortCode: code,
      shortUrl: `http://localhost:3000/api/shorten/url/${identifier}`,
    },
    message: "create a new url",
  });
});

router.delete("/url/:code", async (req, res) => {
  const { code } = req.params;

  const currentUrls = await readUrls();

  const filteredUrl = currentUrls.filter(
    (item) => item.code !== code && item.alias !== code
  );

  if (filteredUrl.length === currentUrls.length) {
    return res.status(404).json({ success: false, message: "url not exist" });
  }

  await writeUrls(filteredUrl);

  return res.status(200).json({
    success: true,
    result: filteredUrl,
    message: "Deleted successfully",
  });
});

export default router;
