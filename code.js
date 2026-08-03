function doPost(e) {
  var tokenBot = PropertiesService.getScriptProperties().getProperty('TELEGRAM_BOT_TOKEN') || "";
  var bot = new lumpia.init(tokenBot);
  initWizardStage(bot);
  setupMessageRouters(bot);
  bot.doPost(e);
}

function doGet(e) {
  var params = e && e.parameter ? e.parameter : {};
  var token = params.token || '';
  var adminToken = PropertiesService.getScriptProperties().getProperty('ADMIN_TOKEN') || '';

  // Belum ada token: buka panel supaya token pertama bisa diisi dari sana.
  // Tanpa ini panel terkunci oleh properti yang hanya bisa diisi lewat panel.
  // Celahnya sempit — URL-nya sudah dilindungi deployment ID yang tak tertebak,
  // dan tertutup begitu token pertama disimpan.
  if (!adminToken) {
    return renderAdminPanel_(true);
  }
  if (token !== adminToken) {
    return HtmlService.createHtmlOutput('<h2>401 Unauthorized</h2><p>Append ?token=YOUR_ADMIN_TOKEN to the URL.</p>');
  }

  return renderAdminPanel_(false);
}

function renderAdminPanel_(setupMode) {
  var t = HtmlService.createTemplateFromFile('sidebar');
  t.setupMode = setupMode;
  return t.evaluate()
    .setTitle('Vira Bot V4 Admin')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}