## Summary

Describe the change and why it is needed.

## Type of change

- [ ] Bug fix
- [ ] UI or accessibility improvement
- [ ] Documentation
- [ ] Refactor or cleanup
- [ ] Protocol or hardware behavior change

## Hardware testing

- [ ] Not hardware-tested
- [ ] Tested on a wired Portronics Hydra 10 (`0x258A:0x010C`)

If tested, describe the effect, report strategy and result.

## Safety checklist

- [ ] No unverified HID commands, report IDs or packet formats were added.
- [ ] No firmware, config/NVRAM or wireless RGB writes were added without verification.
- [ ] No blind probing of unknown reports was added.
- [ ] No telemetry, remote assets or unnecessary network access was added.
- [ ] `npm run verify` passes.

## Test plan

List the steps a reviewer should follow to verify the change.
