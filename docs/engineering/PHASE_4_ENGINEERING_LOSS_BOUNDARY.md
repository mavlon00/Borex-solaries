# Phase 4 Engineering Loss Boundary

## Battery sizing chain

```text
AC backup energy
-> inverter efficiency once
-> battery discharge efficiency once
-> depth of discharge once
-> nominal battery energy
```

Battery charging efficiency is not applied in battery sizing.

## PV sizing chain

### Daytime AC demand

```text
AC daytime demand
-> inverter efficiency once
-> PV-side and wiring losses once
```

### Nighttime AC demand

```text
AC nighttime demand
-> inverter efficiency once
-> battery discharge efficiency once
-> battery charging efficiency once
-> PV-side and wiring losses once
```

## Source output boundary

The selected solar-resource record declares whether it represents:

- Panel/DC output.
- PV array before inverter.
- AC output after inverter.

The engine applies a factor only if the source does not already include it.

## Current approval status

The loss-boundary methodology is implemented in software, but the final engineering approval remains unresolved.

The advanced methodology remains `3.0.0-draft`.

No production recommendation is eligible until the methodology and loss factors are approved.
