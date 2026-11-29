async initProfile() {
    const userId = getUserId();
    if (!userId) return;
    const { data } = await supabase.from("profiles").select("*").eq("telegram_id", userId).single();
    
    // Получаем ID пригласившего из ссылки (если он есть)
    let referredBy = null;
    if (tg?.initDataUnsafe?.start_param?.startsWith("ref_")) {
      referredBy = Number(tg.initDataUnsafe.start_param.replace("ref_", ""));
    }

    if (!data) {
      // Если профиля нет, создаем его
      const { data: newProfile } = await supabase.from("profiles").insert({ 
        telegram_id: userId, petards: 0, referred_by: referredBy 
      }).select().single();
      
      if (newProfile) set({ profile: newProfile });
      
      // Начисляем бонус пригласившему
      if (referredBy) {
        const { data: refProfile } = await supabase.from("profiles").select("petards").eq("telegram_id", referredBy).single();
        if (refProfile) await supabase.from("profiles").update({ petards: refProfile.petards + 5 }).eq("telegram_id", referredBy);
      }
    } else {
      // Если профиль УЖЕ ЕСТЬ, но человека пригласили, а он еще не привязан
      if (referredBy && !data.referred_by && referredBy !== userId) {
        // Привязываем друга к пригласившему
        await supabase.from("profiles").update({ referred_by: referredBy }).eq("telegram_id", userId);
        
        // Начисляем 5 петард пригласившему
        const { data: refProfile } = await supabase.from("profiles").select("petards").eq("telegram_id", referredBy).single();
        if (refProfile) await supabase.from("profiles").update({ petards: refProfile.petards + 5 }).eq("telegram_id", referredBy);
        
        // Обновляем локальный профиль
        set({ profile: { ...data, referred_by: referredBy } });
      } else {
        set({ profile: data });
      }
    }
  },