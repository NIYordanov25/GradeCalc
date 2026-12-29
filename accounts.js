"use strict";

(() => {
  const endpoint = "https://oadkxuozrecybknxyyxx.supabase.co";
  const publicKey = "sb_publishable_XdWZCfrleTT1yh52azBwtQ_xswbCLdi";
  const site = "https://gradecalc-bg.netlify.app/";
  const status = message => $("#save-status").textContent = message;
  const emptyBook = () => ({version:1, subjects:[], projected:false, light:false});
  let clientPromise;
  let active = null;
  let guestBook = data;

  // Временните чернови принадлежат на конкретен профил. Всеки отворен
  // раздел записва отделно, за да запази копие и при едновременни промени.
  const draftPrefix = id => "gradecalc-draft:" + id + ":";
  function keepDraft(account) {
    try {
      localStorage.setItem(account.draftKey, JSON.stringify(data));
      return true;
    } catch { return false; }
  }
  function forgetDraft(account) {
    try { localStorage.removeItem(account.draftKey); } catch {}
  }

  function lockBook(locked) {
    $("#overview").inert = locked;
    $("#theme").disabled = locked;
    $("#data-btn").disabled = locked;
    menu(false);
  }

  async function getClient() {
    if (!clientPromise) {
      clientPromise = import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.8/+esm")
        .then(({createClient}) => {
          const client = createClient(endpoint, publicKey);
          // Обработваме сесията след приключване на вътрешната операция по вход.
          client.auth.onAuthStateChange((event, session) => {
            setTimeout(() => {
              switchAccount(client, session?.user);
              if (event === "PASSWORD_RECOVERY" && session?.user) showNewPassword(client);
            }, 0);
          });
          return client;
        }).catch(error => {clientPromise = null; throw error;});
    }
    return clientPromise;
  }

  function switchAccount(client, user) {
    if ((user?.id || null) === (active?.id || null)) return;
    if (!active) guestBook = data;
    dialog.close();
    if (active) clearTimeout(active.timer);
    active = null;
    $("#account").textContent = user ? "Профил" : "Вход";
    if (!user) {
      data = guestBook;
      lockBook(false);
      status("Данните се запазват на това устройство");
      render();
      return;
    }
    active = {client, id:user.id, email:user.email, revision:0, baseline:null,
      draftKey:draftPrefix(user.id) + uid(), ready:false, busy:false, dirty:false};
    data = emptyBook();
    render();
    lockBook(true);
    sync(active);
  }

  function table(a) { return a.client.from("gradecalc_books"); }

  // Записваме само върху прочетената версия. При конфликт пазим местната
  // чернова за експорт и зареждаме по-новите оценки от профила.
  async function sync(a) {
    if (!a || a !== active || a.busy) return;
    a.busy = true;
    try {
      if (a.dirty) {
        const sent = JSON.stringify(data);
        const row = {book:JSON.parse(sent), revision:a.revision + 1};
        const write = a.revision
          ? table(a).update(row).eq("owner_id",a.id).eq("revision",a.revision)
          : table(a).insert({...row, owner_id:a.id});
        const {data:updated,error} = await write.select("revision").maybeSingle();
        if (active !== a) return;
        if (error && error.code !== "23505") throw error;
        if (!updated) {
          if (!keepDraft(a)) throw new Error();
          a.draftKey = draftPrefix(a.id) + uid();
          a.dirty = false;
          a.ready = false;
          dialog.close();
          lockBook(true);
          notify("Има промени от друго устройство. Местното копие е в „Профил → Чернови“.");
        } else {
          a.revision = updated.revision;
          a.baseline = sent;
          a.dirty = JSON.stringify(data) !== sent;
          if (!a.dirty) forgetDraft(a);
          status(a.dirty ? "Записване в профила…" : "Запазено в профила");
          return;
        }
      }
      if (a.ready && dialog.open) return;
      const {data:row,error} = await table(a).select("book,revision").eq("owner_id",a.id).maybeSingle();
      if (active !== a) return;
      if (error) throw error;
      // По време на заявката потребителят може да е започнал редакция.
      if (a.dirty || (a.ready && dialog.open)) return;
      if (!a.ready || (row?.revision || 0) !== a.revision) {
        data = row ? readData(JSON.stringify(row.book)) : emptyBook();
        a.baseline = JSON.stringify(data);
        a.revision = row?.revision || 0;
        a.ready = true;
        lockBook(false);
        render();
      }
      status("Синхронизирано с профила");
    } catch {
      if (active === a) status(a.dirty ? "Промените чакат запис. Опитай отново от „Профил“." :
        "Зареждането не успя. Провери връзката и настройките на профила.");
    } finally {
      a.busy = false;
      if (active === a && a.dirty && a.again) {
        a.again = false;
        schedule(a);
      }
    }
  }

  function schedule(a) {
    clearTimeout(a.timer);
    a.timer = setTimeout(() => sync(a), 250);
  }
  window.saveAccountBook = () => {
    const a = active;
    if (!a) return false;
    if (a.ready && (a.busy || a.dirty || JSON.stringify(data) !== a.baseline)) {
      a.dirty = true;
      status(keepDraft(a) ? "Записване в профила…" : "Местният запис не успя. Записване в профила…");
      a.again = a.busy;
      schedule(a);
    }
    return true;
  };

  function showAuth(mode = "login", initialEmail = "") {
    const register = mode === "register";
    const recover = mode === "recover";
    const title = recover ? "Възстановяване на парола" : register ? "Регистрация" : "Вход";
    show(title, `<form id="auth-form" novalidate>
      <label class="field">Имейл<input name="email" type="email" autocomplete="email" required></label>
      ${recover ? '<p>Ще получиш връзка за избор на нова парола.</p>' : `<label class="field">Парола<input name="password" type="password" autocomplete="${register?"new-password":"current-password"}" required></label>`}
      ${mode === "login" ? '<button type="button" class="textbtn" id="forgot-password">Забравена парола?</button>' : ""}
      <p role="status" id="auth-message"></p><div class="dialog-actions">
      <button type="button" class="textbtn" id="auth-switch">${mode === "login" ? "Регистрация" : "Към входа"}</button>
      <button class="primary" type="submit">${recover ? "Изпрати връзка" : title}</button></div></form>`);
    const form = $("#auth-form");
    form.elements.email.value = initialEmail;
    $("#auth-switch").onclick = () => showAuth(mode === "login" ? "register" : "login", form.elements.email.value);
    if (mode === "login") $("#forgot-password").onclick = () => showAuth("recover", form.elements.email.value);
    const message = $("#auth-message");
    form.onsubmit = async event => {
      event.preventDefault();
      const email = form.elements.email.value.trim();
      const password = form.elements.password?.value;
      if (!email || !form.elements.email.validity.valid) {
        message.textContent = "Въведи валиден имейл адрес."; return;
      }
      if (!recover && (!password || (register && password.length < 8))) {
        message.textContent = register ? "Избери парола с поне 8 знака." : "Въведи паролата си."; return;
      }
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      message.textContent = "Свързване…";
      try {
        const {auth} = await getClient();
        let result;
        if (recover) {
          result = await auth.resetPasswordForEmail(email, {redirectTo:site});
        } else {
          result = register
          ? await auth.signUp({email,password,options:{emailRedirectTo:site}})
          : await auth.signInWithPassword({email,password});
        }
        if (result.error) {
          const errors = {
            invalid_credentials:"Провери имейла и паролата си.",
            email_not_confirmed:"Потвърди имейла си чрез връзката в писмото.",
            weak_password:"Избери по-силна парола.",
            over_email_send_rate_limit:"Изчакай малко, преди да поискаш ново писмо.",
            over_request_rate_limit:"Твърде много опити. Опитай отново след малко."
          };
          message.textContent = errors[result.error.code] || "Заявката не успя. Провери данните си и опитай отново.";
        } else if (recover) {
          message.textContent = "Ако има профил с този имейл, ще получиш писмо с връзка за нова парола.";
        } else if (register && !result.data.session) {
          form.elements.password.value = "";
          message.textContent = "Провери пощата си за връзка за потвърждение. След това влез в профила си.";
        }
      } catch {message.textContent = "Няма връзка с услугата. Опитай отново.";}
      finally {submit.disabled = false;}
    };
  }

  function showNewPassword(client) {
    show("Нова парола", `<form id="new-password-form" novalidate>
      <label class="field">Нова парола<input name="password" type="password" autocomplete="new-password" required></label>
      <label class="field">Повтори паролата<input name="repeat" type="password" autocomplete="new-password" required></label>
      <p role="status"></p><div class="dialog-actions"><button class="primary" type="submit">Запази паролата</button></div></form>`);
    const form = $("#new-password-form");
    const message = form.querySelector('[role="status"]');
    form.elements.password.focus();
    form.onsubmit = async event => {
      event.preventDefault();
      const password = form.elements.password.value;
      if (password.length < 8) {message.textContent = "Избери парола с поне 8 знака."; return;}
      if (password !== form.elements.repeat.value) {message.textContent = "Двете пароли не съвпадат."; return;}
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      message.textContent = "Записване…";
      try {
        const {error} = await client.auth.updateUser({password});
        if (error) {
          message.textContent = error.code === "same_password" ? "Избери парола, различна от досегашната." :
            error.code === "weak_password" ? "Избери по-силна парола." : "Паролата не беше променена. Поискай нова връзка и опитай отново.";
          return;
        }
        if (form.isConnected) dialog.close();
        notify("Новата парола е запазена.");
      } catch {message.textContent = "Няма връзка с услугата. Опитай отново.";}
      finally {submit.disabled = false;}
    };
  }

  function profile() {
    const a = active;
    if (!a) {showAuth();return;}
    let drafts = [];
    try { drafts = Object.keys(localStorage).filter(key => key.startsWith(draftPrefix(a.id))); } catch {}
    show("Моят профил", `<p>${safe(a.email)}</p><p id="sync-state"></p>
      <div class="field"><button class="primary" id="refresh-book">Синхронизирай сега</button>
      ${a.ready && !data.subjects.length && guestBook.subjects.length ? '<button class="textbtn" id="copy-guest">Прехвърли предметите от това устройство</button>' : ""}
      ${drafts.length ? '<h3>Чернови</h3><p>Изтегли копие. За възстановяване използвай „Данни → Импорт“.</p>' : ""}
      ${drafts.map((_,i)=>'<button class="textbtn" data-draft="'+i+'">Изтегли чернова '+(i+1)+'</button>').join("")}
      </div><div class="dialog-actions"><button class="textbtn" id="logout">Изход от това устройство</button></div>`);
    $("#sync-state").textContent = $("#save-status").textContent;
    $("#refresh-book").onclick = () => {dialog.close();sync(a);};
    if ($("#copy-guest")) $("#copy-guest").onclick = () => {
      data = readData(JSON.stringify(guestBook));
      dialog.close();changed();
    };
    document.querySelectorAll("[data-draft]").forEach(button => button.onclick = () => {
      try { downloadBook(readData(localStorage.getItem(drafts[Number(button.dataset.draft)]))); }
      catch {notify("Черновата вече е записана или не е достъпна.");}
    });
    $("#logout").onclick = async () => {
      if (a.dirty && !keepDraft(a)) {
        $("#sync-state").textContent = "Първо запази копие чрез „Данни → Експорт“.";return;
      }
      const {error} = await a.client.auth.signOut({scope:"local"});
      if (error) $("#sync-state").textContent = "Изходът не успя. Опитай отново.";
    };
  }

  $("#account").onclick = profile;
  window.addEventListener("online", () => sync(active));
  window.addEventListener("focus", () => sync(active));
  setInterval(() => {if (!document.hidden) sync(active);}, 15000);
  getClient().catch(() => status("Локален режим · няма връзка с профила"));
})();
