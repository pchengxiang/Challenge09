// 後端 API 路由範例
app.post("/api/knots", async (req, res) => {
    const { tree } = req.body;
    // 直接用 upsert 覆蓋更新該使用者的整棵樹
    await db.collection("scripts").updateOne(
        { userId: "default_user" },
        { $set: { tree, updatedAt: new Date() } },
        { upsert: true }
    );
    res.json({ success: true });
});

app.get("/api/knots", async (req, res) => {
    const doc = await db.collection("scripts").findOne({ userId: "default_user" });
    if (!doc) return res.status(404).json({ message: "No data" });
    res.json({ tree: doc.tree });
});