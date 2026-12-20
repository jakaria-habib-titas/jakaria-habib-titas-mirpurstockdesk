/** Master item list for the Mirpur branch store — exactly as supplied. */
export type SeedItem = { n: string; c: string; u: string; a?: boolean };

export const SEED_ITEMS: SeedItem[] = [
  // ---- Housekeeping -------------------------------------------------
  { n: "Aerosol Spray, 475 ml/Btl", c: "Housekeeping", u: "Btl" },
  { n: "Toilet Paper, White", c: "Housekeeping", u: "roll" },
  { n: "Air freshner", c: "Housekeeping", u: "pcs" },
  { n: "Toilet freshner with Case", c: "Housekeeping", u: "pcs" },
  { n: "Duster Cloth,", c: "Housekeeping", u: "pcs" },
  { n: "Paper, Facial Tissue", c: "Housekeeping", u: "box" },
  { n: "Mophead Wet Cotton, 2lb", c: "Housekeeping", u: "pcs" },
  { n: "Powder, Cleaner Vim,750gm/Btl.", c: "Housekeeping", u: "Btl" },
  { n: "Laundry Detergent Powder 200gm/pkt (Jet)", c: "Housekeeping", u: "pkt" },
  { n: "Liquid Soap", c: "Housekeeping", u: "Btl" },
  { n: "Disposable Paper Glass", c: "Housekeeping", u: "pcs" },
  { n: "Floor Cleaning Solution 1000ml/Bottle", c: "Housekeeping", u: "Btl" },
  { n: "Toilet Bowl Cleaning Solution 750ml/Bottle", c: "Housekeeping", u: "Btl" },
  { n: "Glass Cleaner", c: "Housekeeping", u: "Btl" },
  { n: "Sodium Hypochlorite Clorex Laundry 4ltr/Btl.", c: "Housekeeping", u: "Btl" },

  // ---- Hygiene / consumables ---------------------------------------
  { n: "Hand Sanitizer", c: "Consumables", u: "Btl" },
  { n: "Clinical Bed Tissue, standard", c: "Consumables", u: "pcs" },
  {
    n: "Drinking Water Bottle 250 ml (Not in Use)",
    c: "Consumables",
    u: "bottle",
    a: false,
  },
  { n: "Hand Towel", c: "Consumables", u: "pcs" },
  { n: "Cotton Absorbent, 400 gm/Roll", c: "Consumables", u: "roll" },
  { n: "Tongue Depressor, Wooden 500/Pkt", c: "Consumables", u: "pkt" },
  { n: "Urine Collector, Pediatric 100/Pkt", c: "Consumables", u: "pkt" },
  { n: "Tourniquet", c: "Consumables", u: "pcs" },
  { n: "Dressing Aid", c: "Consumables", u: "pcs" },
  { n: "Alcohol Swab", c: "Consumables", u: "pkt" },
  { n: "Plastic Syringe 3cc", c: "Consumables", u: "pcs" },
  { n: "Syringe Disp. 5cc. 100/box", c: "Consumables", u: "box" },
  { n: "Syringe Disp. 10cc. 100/box", c: "Consumables", u: "box" },
  { n: "Blade Sera Sharp, Blood Lancet 200/pkt", c: "Consumables", u: "pkt" },

  // ---- PPE ----------------------------------------------------------
  { n: "Disposable Face Mask", c: "PPE", u: "pcs" },
  { n: "Nitrile Examination Gloves Non powder", c: "PPE", u: "box" },
  { n: "Hand Goves Latex", c: "PPE", u: "box" },

  // ---- Blood collection --------------------------------------------
  { n: "Plasma Separator Tube ( PST )", c: "Blood Collection", u: "tube" },
  { n: "Serum Separator Tube (SST)", c: "Blood Collection", u: "tube" },
  { n: "Serum Clot Activator Tube 4 ml", c: "Blood Collection", u: "tube" },
  { n: "Fluoride Plus Tube 2 ml", c: "Blood Collection", u: "tube" },
  { n: "EDTA K2 Tube 3 ml", c: "Blood Collection", u: "tube" },
  { n: "Coagulation Tube", c: "Blood Collection", u: "tube" },
  { n: "Sodium Citrate Tube 4NC ( N/A )", c: "Blood Collection", u: "tube" },
  {
    n: "Coagulation Tube ( Grainer Bio-one GMBH 2ml - Austria",
    c: "Blood Collection",
    u: "tube",
  },
  { n: "Universal Vacutainer Holder N/A", c: "Blood Collection", u: "pcs" },
  { n: "Multiple Sample Luer Adapter", c: "Blood Collection", u: "pcs" },
  { n: "Blood Collection Set with luer adapter", c: "Blood Collection", u: "pcs" },
  { n: "Scalp Vein Infusion Set, 23g Needle", c: "Blood Collection", u: "pcs" },
  { n: "Blood CS PF", c: "Blood Collection", u: "pcs" },
  { n: "Blood CS Adult", c: "Blood Collection", u: "pcs" },
  { n: "Capillary tube", c: "Blood Collection", u: "pcs" },
  { n: "White Holder for Blood C/S", c: "Blood Collection", u: "pcs" },

  // ---- Reagents & chemicals ----------------------------------------
  { n: "Povidone - Iodine 10% soln.", c: "Reagents & Chemicals", u: "Btl" },
  { n: "Spirit Rectified", c: "Reagents & Chemicals", u: "Btl" },
  { n: "SAVLON, Chlorhexidine+Cetrimide", c: "Reagents & Chemicals", u: "Btl" },
  { n: "75 Gm Glucose", c: "Reagents & Chemicals", u: "pcs" },
  { n: "Tuluene", c: "Reagents & Chemicals", u: "Btl" },

  // ---- Specimen collection -----------------------------------------
  { n: "Specimen Collection Swab - Nasal", c: "Specimen Collection", u: "pcs" },
  { n: "Specimen Collection Swab - Oral", c: "Specimen Collection", u: "pcs" },
  { n: "VTM Media", c: "Specimen Collection", u: "pcs" },
  { n: "AMIES Transport media", c: "Specimen Collection", u: "pcs" },

  // ---- Lab supplies -------------------------------------------------
  { n: "Paper. Filter, No.2,12.5cm", c: "Lab Supplies", u: "pkt" },
  { n: 'Autoclaving Bags 24"X36" 100/Pkt.', c: "Lab Supplies", u: "pkt" },
  { n: "Autoclaving Bag (12 x 24)", c: "Lab Supplies", u: "pkt" },
  { n: "Plastic Container with Scoop 500/box", c: "Lab Supplies", u: "box" },
  { n: "Plastic Container without Scoop 500/box", c: "Lab Supplies", u: "box" },
  { n: "Apilicator with Coton Swab", c: "Lab Supplies", u: "pcs" },
  { n: "Zip Lock Bag Exp. N/A", c: "Lab Supplies", u: "pkt" },
  { n: "Falcon/Micro Centriguge 15 ML", c: "Lab Supplies", u: "pcs" },
  { n: "Empty Petridish", c: "Lab Supplies", u: "pcs" },
  { n: "Aluminium foil paper", c: "Lab Supplies", u: "roll" },

  // ---- Stationery & forms ------------------------------------------
  { n: "Laboratory Report Form 500 Sheets/Pkt", c: "Stationery & Forms", u: "pkt" },
  { n: "Money receipt form", c: "Stationery & Forms", u: "book" },
  { n: "Envelope, Laboratory Report 50/Pkt", c: "Stationery & Forms", u: "pkt" },
  { n: "Paper, Offset, A-4 Size 500/Ream", c: "Stationery & Forms", u: "ream" },
  { n: 'Paper Masking Tape 1"x60 Yds/Roll', c: "Stationery & Forms", u: "roll" },
  { n: "Staples for staple machine 500/pkt", c: "Stationery & Forms", u: "pkt" },
  { n: "Printer Roll 60*30 mm (Registration ID)", c: "Stationery & Forms", u: "roll" },
  { n: "Printer Roll 38*30 mm (Sample ID)", c: "Stationery & Forms", u: "roll" },
  { n: "Registration Card", c: "Stationery & Forms", u: "pcs" },
  { n: "Q-Pro Token Roll", c: "Stationery & Forms", u: "roll" },
  { n: "Stamp Ink", c: "Stationery & Forms", u: "bottle" },

  // ---- Printer toner / cartridge ------------------------------------
  { n: "Canon Image Class LBP 325x - 56 L (UTR & GUL)", c: "Printer Toner", u: "pcs" },
  { n: "HP LaserJet M507 - 89 A- DHN", c: "Printer Toner", u: "pcs" },
  { n: "HP LaserJet M404dn - 59 A - BAR", c: "Printer Toner", u: "pcs" },
  { n: "HP LaserJet M404dn- 76 A - NIK & EXE", c: "Printer Toner", u: "pcs" },
  { n: "HP LaserJet M608- 37 A -SRU Report", c: "Printer Toner", u: "pcs" },
  { n: "HP LaserJet M602 - 90 A - SRU Billing", c: "Printer Toner", u: "pcs" },
  { n: "HP LaserJet M605 - 81 A - SRU Billing", c: "Printer Toner", u: "pcs" },
  { n: "HP LaserJet M402dn - 26A - SRU Covid", c: "Printer Toner", u: "pcs" },
  { n: "TOSHIBA eStudio 4618A- 5018c- SRU Office", c: "Printer Toner", u: "pcs" },

  // ---- Safety & fire -------------------------------------------------
  { n: "Sharp Container Color Red Capacity - 6ltr.", c: "Safety", u: "pcs" },
  { n: "Fire Ball", c: "Safety", u: "pcs" },
  { n: "Fire Extinguisher Regular", c: "Safety", u: "pcs" },
  { n: "Fire Extinguisher Co2", c: "Safety", u: "pcs" },
];
