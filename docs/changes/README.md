# Release notes waiting for the next version

A change people will notice adds one file here, named after the change, such as `sponsor-search.md`:

```
minor
**For you:** What changed and where, in plain words.
```

The first line is `minor` for a feature or `patch` for a fix. Leave out file names, code and ticket numbers. Never edit the version numbers or `docs/CHANGELOG.md`: the release job on main picks the next version, writes both and removes the file. A merge with no file here releases nothing.
