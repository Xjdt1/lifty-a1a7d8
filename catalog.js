/* Каталог материалов из общей папки Drive и базовые рабочие вкладки. */
(function () {
  "use strict";
  var DRIVE = "https://drive.google.com/drive/folders/1A5zC0nD5ibkb58rnXQ3SZm08Aw5dlpx5";
  window.DRIVE_LIBRARY = [
    { group: "Schindler / диагностика", files: [
      "5500 Diagnostik RU_06.pdf", "5500Пусконаладка 5500.pdf", "2400.pdf", "19982_1.pdf",
      "27046 (S210710 - R283781-80).pdf", "958174D03_en_K.1_958174D03_en_K.1_Draft_ru.xls"
    ]},
    { group: "Otis / CompassPlus / E2", files: [
      "1_BasicTraining_CompassPlus_SSIB_2018-04-12_13.pdf", "2_BasicTraining_CompassPlus_Product Overview_2018-04-12_13.pdf",
      "3_BasicTraining_CompassPlus_Ordering_2018-04-12_13.pdf", "4_BasicTraining_CompassPlus_InstallationProcess_2018-04-12_13.pdf",
      "5_BasicTraining_CompassPlus_Startup_Troubleshooting_2018-04-12_13.pdf", "5a_BasicTraining_CompassPlus_Create_Overview_2018-04-12_13.pdf",
      "6_BasicTraining_CompassPlus_SystemSetup_Customizing_2018-04-12_13.pdf", "7_BasicTraining_CompassPlus_SpecialFunctions_2018-04-12_13.pdf",
      "1_BasicTraining_E2_SSIB_2018-04-10.pdf", "2_BasicTraining_E2_522M_2018-04-10.pdf",
      "3_BasicTraining_E2_ElectronicSafetyChain_2018-04-10.pdf", "4_BasicTraining_E2_InstallationSetup_2018-04-10.pdf",
      "5_BasicTraining_E2_Troubleshooting_2018-04-10.pdf"
    ]},
    { group: "Arkel / ARCODE / MCTC", files: [
      "01.ARION MRL.ОБЩИЕ ПОЛОЖЕНИЯ.pdf", "5Arcode_param_ref_man_kattRUS.pdf",
      "1_MCTC-DDS-T1_V2.1_20230607_1_RUSSIA_P.7z", "27.06.2022 Система управления СМАРТ КОНТРОЛЛЕР.pdf"
    ]},
    { group: "Монтаж и сервис", files: [
      "03 - FIM Installation manual_2016-10-11.pdf", "05 - TIP Installation Tutorial_2018-01-04.pdf",
      "06 - TIP Pass Code Setup and Operations_2018-01-04.pdf", "07 - TIP Installation for Modernization_2018-01-04.pdf",
      "79-09-003 Jobsite Instructions RUS.doc", "51384 Installation manuals (Electrical).pdf",
      "1085677_03_A_02_ExN_13xx_Aufzugtechnik_en.pdf", "31400_UG 4.pdf"
    ]},
    { group: "Схемы и оборудование", files: [
      "13VTR.pdf", "8642 SWORD новая Схема.pdf", "8642 SWORD схема MRL.pdf", "703950.pdf",
      "298413552_RPI.pdf", "298415040 RPl.pdf", "298416044 с контактом приямка.pdf",
      "298417171_all_ru.pdf", "298419225 гидравлика MC2.pdf", "0001.tif", "0002.tif", "0003.tif"
    ]}
  ];
  window.DRIVE_FOLDER_URL = DRIVE;

  /* Модель может быть выбрана по документации, даже если данные ещё не разобраны. */
  window.LIFT_VARIANTS = {
    schindler5500: {
      id: "schindler5500", brand: "Schindler", name: "Schindler 5500",
      board: "Диагностика и пусконаладка — по материалам Drive", where: "уточнить по объекту",
      tags: ["schindler", "шиндлер", "5500", "diagnostik"],
      note: "Версия выбрана по документации из общей папки. Перед работой сверить тип контроллера, плату и ревизию ПО на конкретном объекте.",
      sections: [], codeGroups: [], sources: [
        { t: "5500 Diagnostik RU_06.pdf — общая папка Drive", u: DRIVE },
        { t: "5500Пусконаладка 5500.pdf — общая папка Drive", u: DRIVE }
      ]
    },
    "schindler-hydro": {
      id: "schindler-hydro", brand: "Schindler", name: "Schindler — гидравлическое исполнение",
      board: "Схема и гидравлика — требуется идентификация на объекте", where: "уточнить по объекту",
      tags: ["schindler", "шиндлер", "гидравлика", "hydro"],
      note: "Используйте только после сверки клапана, насоса, контроллера и электрической схемы с фактическим лифтом.",
      sections: [], codeGroups: [], sources: [{ t: "298419225 гидравлика MC2.pdf — общая папка Drive", u: DRIVE }]
    }
  };
  Object.keys(window.LIFT_VARIANTS).forEach(function (id) {
    if (!window.LIFTS.some(function (lift) { return lift.id === id; })) window.LIFTS.push(window.LIFT_VARIANTS[id]);
  });
  /* Не показываем неполные карточки: эти системы пока не разобраны до рабочего уровня. */
  window.LIFTS = window.LIFTS.filter(function (lift) {
    return lift.id !== "otis-gen2" && lift.id !== "otis2000vf";
  });
})();
