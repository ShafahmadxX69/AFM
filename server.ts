import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("assets.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS assets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    brand TEXT,
    serial_number TEXT,
    purchase_date TEXT,
    purchase_cost REAL,
    location TEXT,
    condition TEXT,
    assigned_to TEXT,
    status TEXT,
    useful_life INTEGER,
    annual_depreciation REAL,
    current_book_value REAL,
    capacity INTEGER,
    description TEXT,
    image_url TEXT,
    images TEXT
  );

  CREATE TABLE IF NOT EXISTS maintenance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    asset_id TEXT,
    last_maintenance_date TEXT,
    next_maintenance_date TEXT,
    type TEXT,
    technician TEXT,
    cost REAL,
    status TEXT,
    FOREIGN KEY(asset_id) REFERENCES assets(id)
  );

  CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    applicant_name TEXT NOT NULL,
    department TEXT NOT NULL,
    asset_id TEXT NOT NULL,
    date TEXT NOT NULL,
    start_time TEXT NOT NULL,
    end_time TEXT NOT NULL,
    purpose TEXT,
    letter_url TEXT,
    status TEXT DEFAULT 'active',
    FOREIGN KEY(asset_id) REFERENCES assets(id)
  );
`);

// Ensure status, remark, and images columns exist
const tableInfo = db.prepare("PRAGMA table_info(bookings)").all() as any[];
const hasStatus = tableInfo.some(col => col.name === 'status');
const hasRemark = tableInfo.some(col => col.name === 'remark');

if (!hasStatus) {
  db.exec("ALTER TABLE bookings ADD COLUMN status TEXT DEFAULT 'active'");
}
if (!hasRemark) {
  db.exec("ALTER TABLE bookings ADD COLUMN remark TEXT");
}

// Ensure images column exists in assets
const assetTableInfo = db.prepare("PRAGMA table_info(assets)").all() as any[];
const hasImages = assetTableInfo.some(col => col.name === 'images');
if (!hasImages) {
  db.exec("ALTER TABLE assets ADD COLUMN images TEXT");
}

// Ensure remark column exists in maintenance
const maintenanceTableInfo = db.prepare("PRAGMA table_info(maintenance)").all() as any[];
const hasMaintenanceRemark = maintenanceTableInfo.some(col => col.name === 'remark');
if (!hasMaintenanceRemark) {
  db.exec("ALTER TABLE maintenance ADD COLUMN remark TEXT");
}

// Seed Data if empty
const assetCount = db.prepare("SELECT COUNT(*) as count FROM assets").get() as { count: number };
if (assetCount.count === 0) {
  const insertAsset = db.prepare(`
    INSERT INTO assets (id, name, category, brand, serial_number, purchase_date, purchase_cost, location, condition, assigned_to, status, useful_life, annual_depreciation, current_book_value, capacity, description, image_url, images)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const assets = [
    ["AST-001", "Meeting Room A", "Meeting Room", "N/A", "N/A", "2023-01-01", 0, "Floor 1", "Good", "General", "Available", 10, 0, 0, 12, "Large meeting room with 4K projector and video conferencing.", "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=800", JSON.stringify(["https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=800", "https://images.unsplash.com/photo-1431540015161-0bf868a2d407?auto=format&fit=crop&q=80&w=800"])],
    ["AST-002", "Meeting Room B", "Meeting Room", "N/A", "N/A", "2023-01-01", 0, "Floor 1", "Good", "General", "Available", 10, 0, 0, 6, "Cozy meeting room for small teams.", "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&q=80&w=800", JSON.stringify(["https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&q=80&w=800"])],
    ["AST-003", "Toyota Avanza", "Vehicle", "Toyota", "B 1234 ABC", "2022-05-15", 250000000, "Parking Lot", "Good", "GA", "Available", 8, 31250000, 187500000, 7, "Company car for operational needs.", "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&q=80&w=800", JSON.stringify(["https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&q=80&w=800", "https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?auto=format&fit=crop&q=80&w=800"])],
    ["AST-004", "MacBook Pro 14", "Laptop Pool", "Apple", "SN-987654", "2024-01-10", 35000000, "IT Room", "Good", "IT", "Available", 4, 8750000, 35000000, 1, "High-performance laptop for design and development.", "https://images.unsplash.com/photo-1517336714460-4c9889a79683?auto=format&fit=crop&q=80&w=800", JSON.stringify(["https://images.unsplash.com/photo-1517336714460-4c9889a79683?auto=format&fit=crop&q=80&w=800"])],
    ["AST-005", "Epson Projector X1", "Projector", "Epson", "EP-001", "2023-06-20", 5000000, "Storage", "Fair", "GA", "Available", 3, 1666666, 3333334, 1, "Portable projector for presentations.", "https://images.unsplash.com/photo-1535016120720-40c646bebbdc?auto=format&fit=crop&q=80&w=800", JSON.stringify(["https://images.unsplash.com/photo-1535016120720-40c646bebbdc?auto=format&fit=crop&q=80&w=800"])],
    ["AST-006", "Executive Desk", "Furniture", "IKEA", "F-001", "2023-02-10", 2000000, "Room 201", "Good", "Finance", "In Use", 5, 400000, 1600000, 1, "Solid wood desk for executives.", "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&q=80&w=800", JSON.stringify(["https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&q=80&w=800"])],
  ];

  for (const asset of assets) {
    insertAsset.run(...asset);
  }

  const insertMaintenance = db.prepare(`
    INSERT INTO maintenance (asset_id, last_maintenance_date, next_maintenance_date, type, technician, cost, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insertMaintenance.run("AST-003", "2024-01-15", "2024-07-15", "Routine Service", "Auto2000", 1500000, "Completed");
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Request logging middleware
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
  });

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", environment: process.env.NODE_ENV || 'development' });
  });

  // API Routes
  app.get("/api/assets", (req, res) => {
    console.log("Handling /api/assets");
    try {
      const assets = db.prepare(`
      SELECT a.*, 
        CASE 
          WHEN EXISTS (SELECT 1 FROM bookings b WHERE b.asset_id = a.id AND b.status = 'active') THEN 'Booked'
          ELSE 'Available'
        END as dynamic_status
      FROM assets a
    `).all() as any[];
    
    // Map dynamic status to the status field if it's not 'Damaged' or other critical states
    const mappedAssets = assets.map(asset => ({
      ...asset,
      status: (asset.status === 'Damaged' || asset.status === 'Maintenance') ? asset.status : asset.dynamic_status
    }));

    res.json(mappedAssets);
    } catch (error: any) {
      console.error("Error in /api/assets:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/dashboard", (req, res) => {
    console.log("Handling /api/dashboard");
    try {
      const totalAssets = db.prepare("SELECT COUNT(*) as count FROM assets").get() as any;
      const totalValue = db.prepare("SELECT SUM(purchase_cost) as sum FROM assets").get() as any;
      const totalBookValue = db.prepare("SELECT SUM(current_book_value) as sum FROM assets").get() as any;
      const inUse = db.prepare("SELECT COUNT(*) as count FROM assets WHERE status = 'In Use'").get() as any;
      const damaged = db.prepare("SELECT COUNT(*) as count FROM assets WHERE condition = 'Damaged'").get() as any;

      res.json({
        totalAssets: totalAssets.count,
        totalPurchaseValue: totalValue.sum || 0,
        totalCurrentBookValue: totalBookValue.sum || 0,
        assetsInUse: inUse.count,
        assetsDamaged: damaged.count
      });
    } catch (error: any) {
      console.error("Error in /api/dashboard:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/maintenance", (req, res) => {
    console.log("Handling /api/maintenance");
    try {
      const maintenance = db.prepare(`
        SELECT m.*, a.name as asset_name 
        FROM maintenance m 
        JOIN assets a ON m.asset_id = a.id
      `).all();
      res.json(maintenance);
    } catch (error: any) {
      console.error("Error in /api/maintenance:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/bookings", (req, res) => {
    console.log("Handling /api/bookings");
    try {
      const bookings = db.prepare(`
        SELECT b.*, a.name as asset_name, a.category as asset_category
        FROM bookings b
        JOIN assets a ON b.asset_id = a.id
        WHERE b.status = 'active'
      `).all();
      res.json(bookings);
    } catch (error: any) {
      console.error("Error in /api/bookings:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/bookings/history", (req, res) => {
    console.log("Handling /api/bookings/history");
    try {
      const bookings = db.prepare(`
        SELECT b.*, a.name as asset_name, a.category as asset_category
        FROM bookings b
        JOIN assets a ON b.asset_id = a.id
        WHERE b.status IN ('finished', 'aborted')
        ORDER BY b.date DESC, b.start_time DESC
      `).all();
      res.json(bookings);
    } catch (error: any) {
      console.error("Error in /api/bookings/history:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/bookings", async (req, res) => {
    const { applicant_name, department, asset_id, date, start_time, end_time, purpose } = req.body;
    
    try {
      // Check for overlapping bookings
      const overlap = db.prepare(`
        SELECT COUNT(*) as count 
        FROM bookings 
        WHERE asset_id = ? 
        AND date = ? 
        AND status = 'active'
        AND (
          (start_time < ? AND end_time > ?)
        )
      `).get(asset_id, date, end_time, start_time) as { count: number };

      if (overlap.count > 0) {
        return res.status(400).json({ error: "This asset is already booked for the selected time slot." });
      }

      const info = db.prepare(`
        INSERT INTO bookings (applicant_name, department, asset_id, date, start_time, end_time, purpose)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(applicant_name, department, asset_id, date, start_time, end_time, purpose);
      
      // Update asset status if it's currently available
      db.prepare("UPDATE assets SET status = 'Booked' WHERE id = ? AND status = 'Available'").run(asset_id);

      res.json({ success: true, id: info.lastInsertRowid });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/maintenance", async (req, res) => {
    const { asset_id, last_maintenance_date, next_maintenance_date, type, technician, cost, status } = req.body;
    try {
      const info = db.prepare(`
        INSERT INTO maintenance (asset_id, last_maintenance_date, next_maintenance_date, type, technician, cost, status)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(asset_id, last_maintenance_date, next_maintenance_date, type, technician, cost, status);
      res.json({ success: true, id: info.lastInsertRowid });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/assets", async (req, res) => {
    const { id, name, category, brand, serial_number, purchase_date, purchase_cost, location, condition, assigned_to, status, useful_life, annual_depreciation, current_book_value, capacity, description, image_url, images } = req.body;
    try {
      db.prepare(`
        INSERT INTO assets (id, name, category, brand, serial_number, purchase_date, purchase_cost, location, condition, assigned_to, status, useful_life, annual_depreciation, current_book_value, capacity, description, image_url, images)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(id, name, category, brand, serial_number, purchase_date, purchase_cost, location, condition, assigned_to, status, useful_life, annual_depreciation, current_book_value, capacity, description, image_url, images);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/assets/:id", async (req, res) => {
    const { id: oldId } = req.params;
    const { id, name, category, brand, serial_number, purchase_date, purchase_cost, location, condition, assigned_to, status, useful_life, annual_depreciation, current_book_value, capacity, description, image_url, images } = req.body;
    try {
      db.prepare(`
        UPDATE assets SET 
          id = ?, name = ?, category = ?, brand = ?, serial_number = ?, 
          purchase_date = ?, purchase_cost = ?, location = ?, condition = ?, 
          assigned_to = ?, status = ?, useful_life = ?, annual_depreciation = ?, 
          current_book_value = ?, capacity = ?, description = ?, image_url = ?, images = ?
        WHERE id = ?
      `).run(id, name, category, brand, serial_number, purchase_date, purchase_cost, location, condition, assigned_to, status, useful_life, annual_depreciation, current_book_value, capacity, description, image_url, images, oldId);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/assets/:id", async (req, res) => {
    const { id } = req.params;
    try {
      db.prepare("DELETE FROM bookings WHERE asset_id = ?").run(id);
      db.prepare("DELETE FROM maintenance WHERE asset_id = ?").run(id);
      db.prepare("DELETE FROM assets WHERE id = ?").run(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/maintenance/:id/finish", async (req, res) => {
    const { id } = req.params;
    const { remark } = req.body;
    try {
      db.prepare("UPDATE maintenance SET status = 'Completed', remark = ? WHERE id = ?").run(remark, id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/maintenance/:id/abort", async (req, res) => {
    const { id } = req.params;
    const { remark } = req.body;
    try {
      db.prepare("UPDATE maintenance SET status = 'Aborted', remark = ? WHERE id = ?").run(remark || 'Aborted', id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/maintenance/:id", async (req, res) => {
    const { id } = req.params;
    try {
      db.prepare("DELETE FROM maintenance WHERE id = ?").run(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/assets/:id/history", (req, res) => {
    const { id } = req.params;
    try {
      const bookings = db.prepare(`
        SELECT b.*, a.name as asset_name, a.category as asset_category
        FROM bookings b
        JOIN assets a ON b.asset_id = a.id
        WHERE b.asset_id = ? 
        ORDER BY b.date DESC, b.start_time DESC
      `).all(id);
      const maintenance = db.prepare(`
        SELECT m.*, a.name as asset_name 
        FROM maintenance m 
        JOIN assets a ON m.asset_id = a.id
        WHERE m.asset_id = ? 
        ORDER BY m.last_maintenance_date DESC
      `).all(id);
      res.json({ bookings, maintenance });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/bookings/:id/finish", async (req, res) => {
    const { id } = req.params;
    const { remark } = req.body;
    try {
      const booking = db.prepare(`
        SELECT b.*, a.name as asset_name, a.purchase_date, a.purchase_cost, a.location, a.condition
        FROM bookings b
        JOIN assets a ON b.asset_id = a.id
        WHERE b.id = ?
      `).get(id) as any;

      if (!booking) {
        return res.status(404).json({ error: "Booking not found" });
      }

      // Update asset status back to Available
      db.prepare("UPDATE assets SET status = 'Available' WHERE id = ?").run(booking.asset_id);

      // Mark booking as Finished in local DB
      db.prepare("UPDATE bookings SET status = 'finished', remark = ? WHERE id = ?").run(remark, id);

      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/bookings/:id/abort", async (req, res) => {
    const { id } = req.params;
    const { remark } = req.body;
    try {
      const booking = db.prepare("SELECT asset_id FROM bookings WHERE id = ?").get(id) as any;
      if (!booking) return res.status(404).json({ error: "Booking not found" });

      // Update asset status back to Available if it was booked
      db.prepare("UPDATE assets SET status = 'Available' WHERE id = ?").run(booking.asset_id);

      db.prepare("UPDATE bookings SET status = 'aborted', remark = ? WHERE id = ?").run(remark || 'Booking aborted', id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.delete("/api/bookings/:id", async (req, res) => {
    const { id } = req.params;
    try {
      const booking = db.prepare("SELECT asset_id FROM bookings WHERE id = ?").get(id) as any;
      if (booking) {
        db.prepare("UPDATE assets SET status = 'Available' WHERE id = ?").run(booking.asset_id);
      }
      db.prepare("DELETE FROM bookings WHERE id = ?").run(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // API Catch-all
  app.all("/api/*", (req, res) => {
    res.status(404).json({ error: `API route ${req.method} ${req.url} not found` });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
