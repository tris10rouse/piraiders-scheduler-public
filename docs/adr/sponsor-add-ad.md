# Add an ad reads first and moves on the last press

Accepted for Q-175 step 2.

`apiSponsorAdRoute` answers twice. Without `go` it only reads the linked Drive file: its name, type, a video's length, and the sponsor's place in the media folder (`Core.mediaAttachHome`, the four folders when they are on). It makes no folder and renames nothing, so a window closed half-way leaves Drive as it was. With `go`, a file the owner owns moves there and takes the ad's name with its extension kept; a file someone else owns is copied there under that name and the original stays put; with no media folder the owner's file is only renamed and anyone else's is left alone. It never trashes or shares.

The page sends the sponsor's name and kind with its key. A sponsor made on the page and not saved yet is not in the Sheet, and the folder name comes from the name.

Undo on the page takes back the rows, not the Drive move: the file stays in its new place, as Attach an ad leaves its upload.
