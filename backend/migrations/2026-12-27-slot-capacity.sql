-- Prices and limits saved before the capacity of a slot existed get the initial one.
UPDATE prices_and_limits SET configuration = configuration || '{"slotCapacity": 50}';
