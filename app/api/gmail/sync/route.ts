import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import {
  matchCategoryId,
  parseEmail,
  type ParsedTransaction,
} from "@/features/transactions/services/bank-email-parser";

export async function POST(req: Request) {
  try {
    const appsScriptUrl =
      process.env.APPS_SCRIPT_URL ||
      "https://script.google.com/macros/s/AKfycbxTEKBLQpTg7BRBNUtUMm1o2Jd-ODMUpxlBYzLXMiGaR_ltVxRqDc9m4BSpVINkh-7bPQ/exec";

    // 1. Ambil data mentah email dari Google Apps Script / Gmail connector
    const response = await fetch(appsScriptUrl, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Google Apps Script error! status: ${response.status}`);
    }

    const result = await response.json();
    if (!result.success) {
      throw new Error(result.error || "Gagal mengambil data dari Google Apps Script");
    }

    const rawEmails: any[] = result.data || [];
    const parsedTransactions: ParsedTransaction[] = [];

    // 2. Parsing email perbankan
    for (const msg of rawEmails) {
      const emailDate = new Date(msg.date);
      const parsed = parseEmail(msg.subject || "", msg.bodyText || "", emailDate, msg.id);
      if (parsed) {
        parsedTransactions.push(parsed);
      }
    }

    // 3. Ekstrak kredensial otorisasi Supabase
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const supabaseKey =
      process.env.NEXT_PUBLIC_SUPABASE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      "";

    const authHeader = req.headers.get("authorization") || req.headers.get("Authorization");
    let token: string | null = null;
    if (authHeader?.startsWith("Bearer ")) {
      token = authHeader.substring(7);
    }

    const body = await req.json().catch(() => ({}));

    let syncedCount = 0;
    const insertedItems: any[] = [];
    const errors: string[] = [];

    if (supabaseUrl && supabaseKey) {
      // Inisialisasi Supabase client dengan token JWT pengguna untuk mematuhi RLS
      const supabase = createClient(supabaseUrl, supabaseKey, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
        global: {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        },
      });

      let userId: string | null = null;

      if (token) {
        const { data: userData } = await supabase.auth.getUser(token);
        userId = userData?.user?.id || null;
      }

      if (!userId && body?.userId) {
        userId = body.userId;
      }

      // Jika user tidak terautentikasi sama sekali, kembalikan parsed data tapi beri tahu frontend
      if (!userId) {
        return NextResponse.json(
          {
            success: false,
            error: "Sesi autentikasi tidak ditemukan. Silakan login ke aplikasi Nabatu terlebih dahulu.",
            totalScanned: rawEmails.length,
            parsedTransactions,
            syncedCount: 0,
          },
          { status: 401 }
        );
      }

      // 4. Cari atau inisialisasi akun transaksi pengguna
      let targetAccountId: string | null = body?.accountId || null;

      if (targetAccountId) {
        const { data: accCheck } = await supabase
          .from("accounts")
          .select("id")
          .eq("id", targetAccountId)
          .eq("user_id", userId)
          .maybeSingle();

        if (!accCheck) {
          targetAccountId = null;
        }
      }

      if (!targetAccountId) {
        const { data: userAccounts } = await supabase
          .from("accounts")
          .select("id, name, type")
          .eq("user_id", userId);

        if (userAccounts && userAccounts.length > 0) {
          const primaryAccount =
            userAccounts.find((a) =>
              a.name?.toLowerCase().includes("main") ||
              a.name?.toLowerCase().includes("bri") ||
              a.name?.toLowerCase().includes("bank")
            ) || userAccounts[0];

          targetAccountId = primaryAccount.id;
        } else {
          // Buat akun bawaan jika pengguna belum memiliki akun di tabel accounts
          const { data: createdAcc, error: createAccErr } = await supabase
            .from("accounts")
            .insert({
              user_id: userId,
              name: "Main Balance (Bank BRI)",
              type: "bank",
              institution: "BRI",
              is_active: true,
            })
            .select("id")
            .single();

          if (createdAcc?.id) {
            targetAccountId = createdAcc.id;
          } else {
            console.error("[Gmail Sync] Gagal membuat akun default:", createAccErr);
            errors.push("Gagal membuat akun transaksi default.");
          }
        }
      }

      // 5. Ambil atau inisialisasi kategori transaksi
      const { data: categories, error: catFetchErr } = await supabase
        .from("transaction_categories")
        .select("id, name, type")
        .or(`user_id.eq.${userId},is_default.eq.true`);

      let categoryList = categories || [];

      // Gabungkan kategori yang dikirim dari client frontend jika ada
      if (Array.isArray(body?.categories) && body.categories.length > 0) {
        for (const cat of body.categories) {
          if (cat.id && !categoryList.some((c) => c.id === cat.id)) {
            categoryList.push(cat);
          }
        }
      }

      if (categoryList.length === 0) {
        const defaultCategories = [
          { name: "Makanan & Minuman", type: "expense", is_default: false, user_id: userId },
          { name: "Kopi & Nongkrong", type: "expense", is_default: false, user_id: userId },
          { name: "Transportasi", type: "expense", is_default: false, user_id: userId },
          { name: "Belanja", type: "expense", is_default: false, user_id: userId },
          { name: "Tagihan & Utilitas", type: "expense", is_default: false, user_id: userId },
          { name: "Hiburan", type: "expense", is_default: false, user_id: userId },
          { name: "Kesehatan", type: "expense", is_default: false, user_id: userId },
          { name: "Pendidikan", type: "expense", is_default: false, user_id: userId },
          { name: "Gaji & Pemasukan", type: "income", is_default: false, user_id: userId },
          { name: "Pemasukan Lainnya", type: "income", is_default: false, user_id: userId },
          { name: "Lainnya", type: "expense", is_default: false, user_id: userId },
        ];

        const { data: insertedCats, error: insertCatErr } = await supabase
          .from("transaction_categories")
          .insert(defaultCategories)
          .select("id, name, type");

        if (insertCatErr) {
          console.error("[Gmail Sync] Error inserting default categories:", {
            message: insertCatErr.message,
            code: insertCatErr.code,
            details: insertCatErr.details,
          });
        } else if (insertedCats && insertedCats.length > 0) {
          categoryList = insertedCats;
        }
      }

      // 6. Masukkan setiap transaksi dengan pencegahan duplikasi yang ketat
      for (const tx of parsedTransactions) {
        if (!targetAccountId) {
          errors.push("Akun transaksi belum siap untuk menyimpan data.");
          break;
        }

        try {
          // A. Cek duplikasi via external_id (id email unik dari Apps Script) atau dedupe_key
          let isDuplicate = false;

          if (tx.emailId) {
            const { data: dupByExt } = await supabase
              .from("transactions")
              .select("id")
              .eq("user_id", userId)
              .or(`external_id.eq.${tx.emailId},dedupe_key.eq.gmail_${tx.emailId}`)
              .limit(1);

            if (dupByExt && dupByExt.length > 0) {
              isDuplicate = true;
            }
          }

          // B. Fallback cek duplikasi via amount, type, dan merchant jika external_id belum tercatat
          if (!isDuplicate) {
            const { data: dupByAttrs } = await supabase
              .from("transactions")
              .select("id")
              .eq("user_id", userId)
              .eq("amount", Math.round(tx.amount))
              .eq("type", tx.type)
              .eq("merchant", tx.description)
              .limit(1);

            if (dupByAttrs && dupByAttrs.length > 0) {
              isDuplicate = true;
            }
          }

          if (isDuplicate) {
            continue;
          }

          // Tentukan ID kategori (wajib ada karena database trigger 'Income and expense require a category')
          let categoryId = matchCategoryId(tx.description, categoryList, tx.type);

          if (!categoryId) {
            const fallbackCat = categoryList.find((c) => c.type === tx.type) || categoryList[0];
            categoryId = fallbackCat?.id;
          }

          // Jika masih belum ada kategori sama sekali di database, buat kategori darurat
          if (!categoryId) {
            const emergencyName = tx.type === "income" ? "Pemasukan" : "Lainnya";
            const { data: emergencyCat, error: emCatErr } = await supabase
              .from("transaction_categories")
              .insert({
                user_id: userId,
                name: emergencyName,
                type: tx.type,
                is_default: false,
              })
              .select("id, name, type")
              .single();

            if (emergencyCat) {
              categoryId = emergencyCat.id;
              categoryList.push(emergencyCat);
            } else {
              console.error("[Gmail Sync] Failed to create emergency category:", {
                message: emCatErr?.message,
                code: emCatErr?.code,
                details: emCatErr?.details,
              });
            }
          }

          if (!categoryId) {
            errors.push(`Kategori tidak dapat ditentukan untuk transaksi "${tx.description}".`);
            continue;
          }

          const newTxPayload = {
            user_id: userId,
            account_id: targetAccountId,
            category_id: categoryId,
            type: tx.type,
            amount: Math.round(tx.amount),
            currency: "IDR",
            merchant: tx.description,
            note: "Synced from Gmail (Bank Notification)",
            transaction_date: tx.date,
            source: "email",
            external_id: tx.emailId || null,
            dedupe_key: tx.emailId ? `gmail_${tx.emailId}` : null,
            review_status: "confirmed",
          };

          let { data: inserted, error: insertError } = await supabase
            .from("transactions")
            .insert(newTxPayload)
            .select()
            .single();

          // Fallback jika database memiliki constraint transactions_check (misal mewajibkan email_message_id saat source='email')
          if (insertError && (insertError.message?.includes("transactions_check") || insertError.details?.includes("transactions_check"))) {
            console.warn(`[Gmail Sync] Constraint transactions_check terpicu untuk "${tx.description}". Mencoba insert ulang dengan source='manual'...`);
            const fallbackPayload = {
              ...newTxPayload,
              source: "manual",
            };
            const retryRes = await supabase
              .from("transactions")
              .insert(fallbackPayload)
              .select()
              .single();

            if (!retryRes.error && retryRes.data) {
              inserted = retryRes.data;
              insertError = null;
            } else if (retryRes.error) {
              // Jika masih gagal, coba payload minimal yang valid
              const minimalPayload = {
                user_id: userId,
                account_id: targetAccountId,
                category_id: categoryId,
                type: tx.type,
                amount: Math.round(tx.amount),
                currency: "IDR",
                merchant: tx.description,
                note: "Synced from Gmail",
                transaction_date: tx.date,
                source: "manual",
                review_status: "confirmed",
              };
              const retryRes2 = await supabase
                .from("transactions")
                .insert(minimalPayload)
                .select()
                .single();

              if (!retryRes2.error && retryRes2.data) {
                inserted = retryRes2.data;
                insertError = null;
              } else {
                insertError = retryRes2.error || retryRes.error;
              }
            }
          }

          if (insertError) {
            console.error(`[Gmail Sync] Insert error for "${tx.description}":`, {
              message: insertError.message,
              code: insertError.code,
              details: insertError.details,
              hint: insertError.hint,
              categoryId: newTxPayload.category_id,
              accountId: newTxPayload.account_id,
            });
            errors.push(`Gagal menyimpan "${tx.description}": ${insertError.message}`);
          } else if (inserted) {
            syncedCount++;
            insertedItems.push(inserted);
          }
        } catch (itemErr: unknown) {
          const msg = itemErr instanceof Error ? itemErr.message : "Gagal memproses item transaksi.";
          errors.push(msg);
        }
      }
    }

    // Jika seluruh transaksi gagal disimpan dan ada error
    if (syncedCount === 0 && errors.length > 0 && parsedTransactions.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Gagal menyimpan transaksi ke database Supabase: ${errors[0]}`,
          syncedCount: 0,
          totalScanned: rawEmails.length,
          parsedTransactions,
          insertedTransactions: [],
          errors,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Berhasil memproses ${rawEmails.length} email. ${syncedCount} transaksi baru disinkronkan ke Supabase.`,
      syncedCount,
      totalScanned: rawEmails.length,
      parsedTransactions,
      insertedTransactions: insertedItems,
      errors: errors.length > 0 ? errors : undefined,
    });
  } catch (error: any) {
    console.error("Gmail sync error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Gagal menyinkronkan transaksi dari Gmail",
      },
      { status: 500 }
    );
  }
}

// GET endpoint for debugging or status check
export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "Gmail Transaction Sync Service",
    provider: "Google Apps Script Connector",
    endpoint: process.env.APPS_SCRIPT_URL ? "Configured" : "Default Built-in",
  });
}
