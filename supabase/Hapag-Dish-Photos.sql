alter table public.hapag_menu add column if not exists photo_data text;

alter table public.hapag_menu drop constraint if exists hapag_menu_photo_check;
alter table public.hapag_menu add constraint hapag_menu_photo_check
  check (photo_data is null or (
    length(photo_data) <= 750000 and
    photo_data ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'
  ));

notify pgrst, 'reload schema';
