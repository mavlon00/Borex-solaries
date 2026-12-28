ALTER TABLE "ApplianceConfiguration"
ADD CONSTRAINT "ApplianceConfiguration_watts_check"
CHECK ("watts" > 0),
ADD CONSTRAINT "ApplianceConfiguration_qty_check"
CHECK ("qty" > 0),
ADD CONSTRAINT "ApplianceConfiguration_hours_check"
CHECK ("hours" >= 0),
ADD CONSTRAINT "ApplianceConfiguration_daytime_hours_check"
CHECK ("daytimeHours" >= 0),
ADD CONSTRAINT "ApplianceConfiguration_nighttime_hours_check"
CHECK ("nighttimeHours" >= 0),
ADD CONSTRAINT "ApplianceConfiguration_usage_check"
CHECK (
    "daytimeHours" + "nighttimeHours" > 0
    AND "daytimeHours" + "nighttimeHours" <= 24
    AND abs("hours" - ("daytimeHours" + "nighttimeHours")) < 0.000001
),
ADD CONSTRAINT "ApplianceConfiguration_surge_check"
CHECK ("surge" >= 1);

ALTER TABLE "SavedProject"
ADD CONSTRAINT "SavedProject_connected_check"
CHECK ("connected" >= 0),
ADD CONSTRAINT "SavedProject_daily_check"
CHECK ("daily" >= 0);
