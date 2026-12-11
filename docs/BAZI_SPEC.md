# Bát Tự

The four pillars use `vi-bazi-solar-terms@1.1.0`. The year changes at Lập Xuân. Month boundaries use the twelve solar month-opening tiết. Day and hour use the Vietnamese civil UTC+07:00 midnight policy. Hidden stems and the Ten Gods follow the documented tables and same/opposite polarity rules referenced in lunar-javascript 1.7.7.

Astronomy Engine independently computes the 732 included terms. The generator checks each against lunar-javascript after conversion from UTC+08:00. The largest observed difference was 51.829 seconds. The service conservatively reports an unsupported result within 60 seconds of a modeled boundary. The fixture set includes both sides of Lập Xuân and the historical demo date. The Bát Tự interface does not infer a luck cycle or life outcome.


The presentation includes the shared 60-pair Nạp Âm table, Tuần Không from the
six ten-pair divisions, and the day stem’s twelve growth stages. Đại vận uses
lunar-javascript 1.7.7, EightChar.getYun sect 2. Civil minutes between the birth
and the next or previous opening solar term are converted into years (4,320
minutes), months (360), days (12), and hours (2 hours per remaining minute).
The fortune pillars advance or reverse from the month pillar according to the
year stem polarity and gender. An additional January 2050 boundary allows
forward Đại vận calculations for December 2049 births. It does not extend the
supported birth-date interval. Optional school-specific Thần Sát remain
outside this profile.
