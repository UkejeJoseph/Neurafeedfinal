import bcrypt from "bcrypt";
import { db } from "./db";
import { users } from "../shared/schema";

async function createAdminUser() {
  const adminEmail = "admin@neurafeed.com";
  const adminPassword = "admin123";
  
  const hashedPassword = await bcrypt.hash(adminPassword, 10);
  
  try {
    const [admin] = await db
      .insert(users)
      .values({
        email: adminEmail,
        password: hashedPassword,
        role: "admin",
      })
      .returning();
    
    console.log("✅ Admin user created successfully!");
    console.log("Email:", adminEmail);
    console.log("Password:", adminPassword);
    console.log("User ID:", admin.id);
    process.exit(0);
  } catch (error: any) {
    if (error.code === "23505") {
      console.log("ℹ️  Admin user already exists");
    } else {
      console.error("❌ Error creating admin user:", error);
    }
    process.exit(1);
  }
}

createAdminUser();
