(function() {

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  // ── Data ──
  function loadData() {
    try {
      return JSON.parse(localStorage.getItem("maratona_data") || '{"alunos":[],"resultados":[]}');
    } catch (e) {
      return { alunos: [], resultados: [] };
    }
  }
  function saveData(data) {
    localStorage.setItem("maratona_data", JSON.stringify(data));
  }

  // ── Reading Texts ──
  var textos = {
    "1": "O macaco ganhou uma mala. Era uma mala bonita, bem grande. Ele ficou feliz! Colocou a mala no chão e abriu. Dentro da mala tinha uma banana, um boné e um livro. O macaco pegou a banana e comeu. Depois, colocou o boné na cabeça. Por fim, abriu o livro e leu uma história. O macaco gostou tanto da mala que levou ela para todo lado. Na escola, no parque, na casa da vovó. A mala era sua melhor amiga!",
    "2": "Raissa e Sofia eram duas amigas que adoravam brincar no quintal. Um dia, elas encontraram um sapo bem sapeca perto da poça d'água. O sapo pulava para todo lado e fazia barulho engraçado. Raissa quis pegar o sapo, mas ele escapou. Sofia riu muito e disse que o sapo era muito esperto. As duas amigas correram atrás do sapo por todo o quintal. Ele pulou no canteiro de flores, na horta da vovó e até na varanda. No final do dia, o sapo voltou para a poça e as meninas foram tomar suco de laranja. Foi o dia mais divertido do verão!",
    "3": "Era noite de lua cheia e todos os bichos do quintal se preparavam para o grande baile. O grilo afinava seu violino, a cigarra aquecia a voz e os vagalumes acendiam suas luzes para decorar o salão. A joaninha colocou seu vestido vermelho de bolinhas pretas e o besouro lustrou suas asas até brilharem como espelhos. A formiga, sempre organizada, arrumou as mesas com folhas e pétalas de flores. Quando a música começou, todos dançaram felizes. O sapo dançou com a borboleta, a aranha girou com o caracol e até a minhoca tentou uns passos engraçados. A festa durou até o sol nascer. E quando os primeiros raios de luz apareceram, todos voltaram para suas casas cansados, mas com o coração cheio de alegria."
  };

  var titulosTextos = {
    banco: "Banco de Palavras (fase inicial)",
    "1": "1º ano — O Macaco e a Mala",
    "2": "2º ano — Raissa, Sofia e o Sapo Sapeca",
    "3": "3º ano — O Baile no Quintal"
  };

  var bancoPalavras = [
    "bola","casa","gato","pato","lua","sol","mão","pé","ovo","uva",
    "asa","rio","dia","rua","pai","mãe","boi","céu","mar","flor",
    "leão","sapo","lobo","vaca","fogo","pão","mel","sal","dor","cor"
  ];

  // ── State ──
  var selectedStudentId = null;
  var selectedStudentIdHist = null;
  var timerInterval = null;
  var timeLeft = 60;
  var timerRunning = false;

  // ── Toast ──
  function showToast(msg, isError) {
    var toast = $("#toast");
    toast.textContent = msg;
    toast.className = "toast" + (isError ? " error" : "");
    setTimeout(function() { toast.classList.add("show"); }, 10);
    setTimeout(function() { toast.classList.remove("show"); }, 2500);
  }

  // ── Tabs ──
  $$(".tab-btn").forEach(function(btn) {
    btn.addEventListener("click", function() {
      $$(".tab-btn").forEach(function(b) { b.classList.remove("active"); });
      btn.classList.add("active");
      var tab = btn.dataset.tab;
      ["cadastro", "leitura", "historico"].forEach(function(t) {
        var el = $("#tab-" + t);
        if (t === tab) el.classList.remove("section-hidden");
        else el.classList.add("section-hidden");
      });
      if (tab === "leitura") renderStudentSelector();
      if (tab === "historico") renderStudentSelectorHist();
    });
  });

  // ── Cadastro ──
  $("#btn-cadastrar").addEventListener("click", function() {
    var nome = $("#nome-aluno").value.trim();
    var turma = $("#turma-aluno").value.trim();
    var ano = $("#ano-aluno").value;
    if (!nome) { showToast("Preencha o nome do aluno!", true); return; }
    if (!turma) { showToast("Preencha a turma!", true); return; }
    if (!ano) { showToast("Selecione o ano!", true); return; }

    var data = loadData();
    data.alunos.push({ id: Date.now().toString(), nome: nome, turma: turma, ano: ano });
    saveData(data);

    $("#nome-aluno").value = "";
    $("#turma-aluno").value = "";
    $("#ano-aluno").value = "";

    renderAlunos();
    showToast("Aluno cadastrado com sucesso! 🎉");
  });

  function renderAlunos() {
    var data = loadData();
    var el = $("#lista-alunos");
    if (data.alunos.length === 0) {
      el.innerHTML = '<div class="no-data">Nenhum aluno cadastrado ainda.</div>';
      return;
    }
    el.innerHTML = data.alunos.map(function(a) {
      return '<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-bottom:1px solid #e2e8f0;">' +
        '<div><strong>' + escapeHTML(a.nome) + '</strong>' +
        '<span style="color:#6b7280;font-size:0.85rem;"> — ' + escapeHTML(a.turma) + ' · ' + a.ano + 'º ano</span></div>' +
        '<button class="delete-btn" data-id="' + a.id + '" title="Remover aluno">🗑️</button>' +
      '</div>';
    }).join("");

    el.querySelectorAll(".delete-btn").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var id = btn.dataset.id;
        var d = loadData();
        d.alunos = d.alunos.filter(function(x) { return x.id !== id; });
        d.resultados = d.resultados.filter(function(x) { return x.alunoId !== id; });
        saveData(d);
        if (selectedStudentId === id) selectedStudentId = null;
        if (selectedStudentIdHist === id) selectedStudentIdHist = null;
        renderAlunos();
        showToast("Aluno removido.");
      });
    });
  }

  function escapeHTML(str) {
    var div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // ── Student selectors ──
  function renderStudentSelector() {
    var data = loadData();
    var el = $("#student-selector");
    if (data.alunos.length === 0) {
      el.innerHTML = '<span class="no-data" style="width:100%">Cadastre um aluno primeiro.</span>';
      $("#section-leitura").classList.add("section-hidden");
      return;
    }
    el.innerHTML = data.alunos.map(function(a) {
      return '<button class="student-chip ' + (a.id === selectedStudentId ? 'active' : '') + '" data-id="' + a.id + '">' + escapeHTML(a.nome) + '</button>';
    }).join("");

    el.querySelectorAll(".student-chip").forEach(function(chip) {
      chip.addEventListener("click", function() {
        selectedStudentId = chip.dataset.id;
        renderStudentSelector();
        $("#section-leitura").classList.remove("section-hidden");

        var student = data.alunos.find(function(x) { return x.id === selectedStudentId; });
        if (student) {
          $("#texto-select").value = student.ano;
          updateTexto();
        }
        resetTimer();
      });
    });

    if (selectedStudentId) {
      $("#section-leitura").classList.remove("section-hidden");
    }
  }

  function renderStudentSelectorHist() {
    var data = loadData();
    var el = $("#student-selector-hist");
    if (data.alunos.length === 0) {
      el.innerHTML = '<span class="no-data" style="width:100%">Cadastre um aluno primeiro.</span>';
      $("#section-historico").classList.add("section-hidden");
      return;
    }
    el.innerHTML = data.alunos.map(function(a) {
      return '<button class="student-chip ' + (a.id === selectedStudentIdHist ? 'active' : '') + '" data-id="' + a.id + '">' + escapeHTML(a.nome) + '</button>';
    }).join("");

    el.querySelectorAll(".student-chip").forEach(function(chip) {
      chip.addEventListener("click", function() {
        selectedStudentIdHist = chip.dataset.id;
        renderStudentSelectorHist();
        $("#section-historico").classList.remove("section-hidden");
        renderHistorico();
        renderChart();
      });
    });

    if (selectedStudentIdHist) {
      $("#section-historico").classList.remove("section-hidden");
      renderHistorico();
      renderChart();
    }
  }

  // ── Texto ──
  function updateTexto() {
    var val = $("#texto-select").value;
    var box = $("#texto-conteudo");
    if (val === "banco") {
      box.innerHTML = '<div class="word-bank">' + bancoPalavras.map(function(w) { return "<span>" + w + "</span>"; }).join("") + '</div>';
    } else if (textos[val]) {
      box.textContent = textos[val];
    } else {
      box.textContent = "Selecione um texto acima.";
    }
  }
  $("#texto-select").addEventListener("change", updateTexto);
  updateTexto();

  function getTituloTexto(textoId) {
    return titulosTextos[textoId] || "Texto não informado";
  }

  // ── Timer ──
  function resetTimer() {
    clearInterval(timerInterval);
    timerRunning = false;
    timeLeft = 60;
    $("#timer-number").textContent = "60";
    $("#timer-circle").className = "timer-circle";
    $("#timer-message").textContent = "";
    $("#btn-iniciar").textContent = "▶️ Iniciar Leitura";
    $("#btn-iniciar").disabled = false;
  }

  $("#btn-iniciar").addEventListener("click", function() {
    if (timerRunning) return;
    if (timeLeft <= 0) { resetTimer(); return; }

    timerRunning = true;
    $("#timer-circle").classList.add("running");
    $("#btn-iniciar").textContent = "⏳ Leitura em andamento...";
    $("#btn-iniciar").disabled = true;
    $("#timer-message").textContent = "";

    timerInterval = setInterval(function() {
      timeLeft--;
      $("#timer-number").textContent = timeLeft;
      if (timeLeft <= 0) {
        clearInterval(timerInterval);
        timerRunning = false;
        $("#timer-circle").className = "timer-circle finished";
        $("#timer-message").textContent = "⏰ Tempo esgotado! Registre o resultado abaixo.";
        $("#btn-iniciar").textContent = "🔄 Reiniciar Cronômetro";
        $("#btn-iniciar").disabled = false;
      }
    }, 1000);
  });

  // ── Salvar resultado ──
  $("#btn-salvar").addEventListener("click", function() {
    if (!selectedStudentId) { showToast("Selecione um aluno!", true); return; }
    var semana = parseInt($("#semana").value);
    var palavras = parseInt($("#palavras").value);
    var obs = $("#observacoes").value.trim();

    if (!semana || semana < 1) { showToast("Informe a semana!", true); return; }
    if (isNaN(palavras) || palavras < 0) { showToast("Informe as palavras lidas!", true); return; }

    var data = loadData();
    var textoId = $("#texto-select").value;
    data.resultados.push({
      id: Date.now().toString(),
      alunoId: selectedStudentId,
      semana: semana,
      textoId: textoId,
      textoTitulo: getTituloTexto(textoId),
      palavras: palavras,
      observacoes: obs,
      data: new Date().toLocaleDateString("pt-BR")
    });
    saveData(data);

    $("#semana").value = "";
    $("#palavras").value = "";
    $("#observacoes").value = "";

    showToast("Resultado salvo com sucesso! ⭐");
  });

  // ── Histórico ──
  function renderHistorico() {
    var data = loadData();
    var resultados = data.resultados
      .filter(function(r) { return r.alunoId === selectedStudentIdHist; })
      .sort(function(a, b) { return a.semana - b.semana; });

    var tbody = $("#tbody-historico");
    var noHist = $("#no-hist");

    if (resultados.length === 0) {
      tbody.innerHTML = "";
      noHist.style.display = "block";
      $("#tabela-historico").style.display = "none";
      $("#export-area").style.display = "none";
      return;
    }

    noHist.style.display = "none";
    $("#tabela-historico").style.display = "";
    $("#export-area").style.display = "block";

    var alunoSelecionado = data.alunos.find(function(a) { return a.id === selectedStudentIdHist; });

    tbody.innerHTML = resultados.map(function(r) {
      var textoTitulo = r.textoTitulo || getTituloTexto(r.textoId || (alunoSelecionado && alunoSelecionado.ano));
      return '<tr>' +
        '<td>Semana ' + r.semana + '</td>' +
        '<td>' + escapeHTML(textoTitulo) + '</td>' +
        '<td><strong>' + r.palavras + '</strong></td>' +
        '<td>' + (r.observacoes ? escapeHTML(r.observacoes) : '—') + '</td>' +
        '<td><button class="delete-btn" data-id="' + r.id + '" title="Remover">🗑️</button></td>' +
      '</tr>';
    }).join("");

    tbody.querySelectorAll(".delete-btn").forEach(function(btn) {
      btn.addEventListener("click", function() {
        var id = btn.dataset.id;
        var d = loadData();
        d.resultados = d.resultados.filter(function(x) { return x.id !== id; });
        saveData(d);
        renderHistorico();
        renderChart();
        showToast("Registro removido.");
      });
    });
  }

  // ── Chart ──
  function renderChart() {
    var data = loadData();
    var resultados = data.resultados
      .filter(function(r) { return r.alunoId === selectedStudentIdHist; })
      .sort(function(a, b) { return a.semana - b.semana; });

    var canvas = $("#chart-canvas");
    var noChart = $("#no-chart");
    var ctx = canvas.getContext("2d");

    if (resultados.length < 2) {
      noChart.style.display = "block";
      canvas.style.display = "none";
      return;
    }

    noChart.style.display = "none";
    canvas.style.display = "block";

    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.parentElement.getBoundingClientRect();
    var w = Math.floor(rect.width - 32);
    var h = Math.min(350, Math.floor(w * 0.5));
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var pad = { top: 30, right: 30, bottom: 50, left: 55 };
    var cw = w - pad.left - pad.right;
    var ch = h - pad.top - pad.bottom;

    var maxVal = Math.max.apply(null, resultados.map(function(r) { return r.palavras; }));
    var yMax = Math.ceil(maxVal / 10) * 10 + 10;

    ctx.clearRect(0, 0, w, h);

    // Grid lines
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    var ySteps = 5;
    for (var i = 0; i <= ySteps; i++) {
      var y = pad.top + ch - (ch * i / ySteps);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + cw, y);
      ctx.stroke();

      ctx.fillStyle = "#6b7280";
      ctx.font = "12px Quicksand, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(Math.round(yMax * i / ySteps), pad.left - 8, y + 4);
    }

    // X labels
    ctx.fillStyle = "#6b7280";
    ctx.textAlign = "center";
    ctx.font = "12px Quicksand, sans-serif";
    var divisor = resultados.length > 1 ? resultados.length - 1 : 1;
    resultados.forEach(function(r, i) {
      var x = pad.left + (cw * i / divisor);
      ctx.fillText("Sem " + r.semana, x, h - pad.bottom + 20);
    });

    // Y axis label
    ctx.save();
    ctx.translate(14, pad.top + ch / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = "#4c1d95";
    ctx.font = "bold 12px Quicksand, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Palavras / min", 0, 0);
    ctx.restore();

    // X axis label
    ctx.fillStyle = "#4c1d95";
    ctx.font = "bold 12px Quicksand, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Semanas", pad.left + cw / 2, h - 6);

    // Points
    var pts = resultados.map(function(r, i) {
      return {
        x: pad.left + (cw * i / divisor),
        y: pad.top + ch - (ch * r.palavras / yMax)
      };
    });

    // Area fill
    var grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + ch);
    grad.addColorStop(0, "rgba(124, 58, 237, 0.25)");
    grad.addColorStop(1, "rgba(124, 58, 237, 0.02)");
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pad.top + ch);
    pts.forEach(function(p) { ctx.lineTo(p.x, p.y); });
    ctx.lineTo(pts[pts.length - 1].x, pad.top + ch);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Line
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    pts.forEach(function(p) { ctx.lineTo(p.x, p.y); });
    ctx.strokeStyle = "#7c3aed";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.stroke();

    // Dots + values
    pts.forEach(function(p, i) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = "white";
      ctx.fill();
      ctx.strokeStyle = "#7c3aed";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#4c1d95";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(resultados[i].palavras, p.x, p.y - 14);
    });
  }

  // ── Exportar CSV ──
  $("#btn-exportar").addEventListener("click", function() {
    var data = loadData();
    var resultados = data.resultados
      .filter(function(r) { return r.alunoId === selectedStudentIdHist; })
      .sort(function(a, b) { return a.semana - b.semana; });

    if (resultados.length === 0) {
      showToast("Nenhum registro para exportar!", true);
      return;
    }

    var aluno = data.alunos.find(function(a) { return a.id === selectedStudentIdHist; });
    var nomeAluno = aluno ? aluno.nome : "Aluno";

    var BOM = "\uFEFF";
    var csv = BOM + "Semana,Texto Lido,Palavras por Minuto,Observações,Data do Registro\n";

    resultados.forEach(function(r) {
      var textoTitulo = r.textoTitulo || getTituloTexto(r.textoId || (aluno && aluno.ano));
      var textoLido = '"' + textoTitulo.replace(/"/g, '""') + '"';
      var obs = r.observacoes ? '"' + r.observacoes.replace(/"/g, '""') + '"' : "";
      csv += r.semana + "," + textoLido + "," + r.palavras + "," + obs + "," + (r.data || "") + "\n";
    });

    var blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "Leitura_" + nomeAluno.replace(/\s+/g, "_") + ".csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast("Arquivo CSV exportado! 📥");
  });

  // ── Init ──
  renderAlunos();

})();
